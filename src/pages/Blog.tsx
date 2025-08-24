import { useState, useEffect } from 'react';
import {
  MagnifyingGlassIcon as Search,
  CalendarIcon as Calendar,
  UserIcon as User,
  ClockIcon as Clock,
  ArrowTrendingUpIcon as TrendingUp
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

const Blog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [blogPosts, setBlogPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const categories = ['All', 'Web Security', 'Malware Analysis', 'Network Security', 'Cryptography', 'News'];

  useEffect(() => {
    const fetchBlogs = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/blogs');
        setBlogPosts(res.data.map(post => ({
          ...post,
          id: post._id,
          publishDate: post.publishDate ? post.publishDate.slice(0, 10) : '',
        })));
      } catch (err) {
        setError('Failed to load blog posts');
      }
      setLoading(false);
    };
    fetchBlogs();
  }, []);

  const filteredPosts = blogPosts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (post.tags && post.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())));
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const generateTLDR = (content: string) => {
    return content.substring(0, 150) + "... [AI Summary: Key threats identified, mitigation strategies discussed, actionable recommendations provided.]";
  };

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4 section-header">
            📖 Cyber Blog
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Latest insights, research, and threat intelligence
          </p>
        </motion.div>

        {/* Search and Filter */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8 space-y-4"
        >
          {/* Search Bar */}
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <input
              type="text"
              placeholder="Search articles, tags..."
              className="w-full pl-10 pr-4 py-3 bg-card border border-primary/30 rounded-lg focus:border-primary focus:outline-none font-mono"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg font-mono text-sm transition-all duration-300 ${
                  selectedCategory === category
                    ? 'bg-primary text-background'
                    : 'bg-card border border-primary/30 text-foreground hover:border-primary/60'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </motion.div>

        {error && <div className="text-red-500 mb-4">{error}</div>}
        {loading ? <div>Loading...</div> : (
        <div className="grid lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Featured Article */}
            {filteredPosts.length > 0 && filteredPosts[0].trending && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mb-4 sm:mb-8"
              >
                <Card className="glass-card border-primary/20 bg-gradient-to-r from-primary/10 to-secondary/10 overflow-hidden">
                  <div className="relative">
                    <img 
                      src={filteredPosts[0].image} 
                      alt={filteredPosts[0].title}
                      className="w-full h-40 sm:h-48 object-cover"
                    />
                    <div className="absolute top-4 left-4">
                      <span className="px-3 py-1 bg-red-500 text-white text-sm font-mono rounded-full flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        Trending
                      </span>
                    </div>
                  </div>
                  <CardHeader>
                    <CardTitle className="text-2xl text-primary hover:text-primary/80 transition-colors cursor-pointer">
                      {filteredPosts[0].title}
                    </CardTitle>
                    <p className="text-muted-foreground">{filteredPosts[0].summary}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <div className="flex items-center gap-1">
                        <User className="h-4 w-4" />
                        <span className="font-mono">{filteredPosts[0].author}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        <span className="font-mono">{filteredPosts[0].publishDate}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span className="font-mono">{filteredPosts[0].readTime}</span>
                      </div>
                    </div>
                    
                    {/* Tags */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {filteredPosts[0].tags.map((tag, index) => (
                        <span 
                          key={index}
                          className="px-2 py-1 bg-muted text-muted-foreground text-xs font-mono rounded"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {/* AI TL;DR */}
                    <div className="bg-card/50 border border-yellow-500/30 rounded-lg p-3 mb-4">
                      <h4 className="text-yellow-500 font-mono font-bold text-sm mb-2">🧠 AI TL;DR:</h4>
                      <p className="text-sm text-muted-foreground">{generateTLDR(filteredPosts[0].content)}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Article Grid */}
            <div className="space-y-4 sm:space-y-6">
              {filteredPosts.slice(filteredPosts[0]?.trending ? 1 : 0).map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: (index + 1) * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="group cursor-pointer"
                >
                  <Card className="glass-card border-primary/20 hover:border-primary/60 transition-all duration-500 overflow-hidden">
                    <div className="md:flex">
                      <div className="md:w-1/3">
                        <img 
                          src={post.image} 
                          alt={post.title}
                          className="w-full h-40 md:h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="md:w-2/3 p-4 sm:p-6">
                        <CardHeader className="p-0 mb-4">
                          <div className="flex justify-between items-start mb-2">
                            <span className="px-2 py-1 bg-primary/20 text-primary text-xs font-mono rounded">
                              {post.category}
                            </span>
                            {post.trending && (
                              <span className="px-2 py-1 bg-red-500/20 text-red-500 text-xs font-mono rounded flex items-center gap-1">
                                <TrendingUp className="h-3 w-3" />
                                Trending
                              </span>
                            )}
                          </div>
                          <CardTitle className="text-xl group-hover:text-primary transition-colors">
                            {post.title}
                          </CardTitle>
                          <p className="text-muted-foreground text-sm">{post.summary}</p>
                        </CardHeader>

                        <CardContent className="p-0">
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                            <div className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              <span className="font-mono">{post.author}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              <span className="font-mono">{post.publishDate}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span className="font-mono">{post.readTime}</span>
                            </div>
                          </div>

                          {/* Tags */}
                          <div className="flex flex-wrap gap-1">
                            {post.tags.map((tag, tagIndex) => (
                              <span 
                                key={tagIndex}
                                className="px-2 py-1 bg-muted text-muted-foreground text-xs font-mono rounded"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </CardContent>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Popular Tags */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">🏷️ Popular Tags</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {['AI', 'SQL Injection', 'Malware', 'Zero Trust', 'APT', 'Cryptography', 'OWASP', 'Phishing'].map((tag) => (
                      <button
                        key={tag}
                        onClick={() => setSearchTerm(tag)}
                        className="px-3 py-1 bg-card border border-primary/30 text-foreground hover:border-primary/60 rounded-full text-sm font-mono transition-colors"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Latest News */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">📰 Latest News</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { title: 'New Chrome 0-day discovered', time: '2h ago' },
                    { title: 'Major data breach at TechCorp', time: '4h ago' },
                    { title: 'CISA releases new advisories', time: '6h ago' },
                    { title: 'Ransomware group targets healthcare', time: '8h ago' }
                  ].map((news, index) => (
                    <div key={index} className="p-3 bg-card/50 rounded-lg border border-primary/20">
                      <p className="font-mono text-sm">{news.title}</p>
                      <p className="text-xs text-muted-foreground">{news.time}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            {/* Subscribe */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary text-lg sm:text-xl">📧 Stay Updated</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Get the latest cybersecurity insights delivered to your inbox.
                  </p>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    className="w-full px-3 py-2 bg-card border border-primary/30 rounded-lg focus:border-primary focus:outline-none font-mono text-sm"
                  />
                  <button className="w-full px-4 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-all duration-300 font-mono text-sm">
                    Subscribe
                  </button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

export default Blog;
