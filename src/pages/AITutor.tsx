import { useState, useRef, useEffect } from 'react';
import { Send, Mic, Volume2, RotateCcw, HelpCircle, Zap, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const AITutor = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'ai',
      content: "Hello! I'm your AI cybersecurity tutor. How can I help you learn today?",
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [tutorMode, setTutorMode] = useState('beginner');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const quickQuestions = [
    "What is SQL injection?",
    "How does XSS work?",
    "Explain buffer overflow",
    "What are the OWASP Top 10?",
    "How to prevent CSRF attacks?",
    "What is a man-in-the-middle attack?"
  ];

  const tutorModes = [
    { id: 'beginner', name: 'Beginner Mode', description: 'Simple explanations with examples' },
    { id: 'expert', name: 'Expert Mode', description: 'Technical depth and advanced concepts' },
    { id: 'practical', name: 'Practical Mode', description: 'Hands-on exercises and labs' }
  ];

  const sendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      content: inputValue,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = {
        id: messages.length + 2,
        type: 'ai',
        content: generateAIResponse(inputValue),
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const generateAIResponse = (question: string) => {
    // Simple response generator based on keywords
    const lowerQuestion = question.toLowerCase();
    
    if (lowerQuestion.includes('sql injection') || lowerQuestion.includes('sqli')) {
      return tutorMode === 'beginner' 
        ? "SQL injection is like putting malicious code into a website's search box to access unauthorized data. Imagine if you could type special commands in a login form that tricks the website into showing you all user passwords!"
        : "SQL injection occurs when untrusted user input is concatenated directly into SQL queries without proper sanitization. Common attack vectors include UNION-based, Boolean-based blind, and time-based blind injections. Prevention involves parameterized queries, input validation, and least privilege principles.";
    }
    
    if (lowerQuestion.includes('xss') || lowerQuestion.includes('cross-site scripting')) {
      return tutorMode === 'beginner'
        ? "Cross-Site Scripting (XSS) is when attackers inject malicious scripts into websites that other users visit. It's like someone putting a hidden note in a public bulletin board that does something bad when you read it."
        : "XSS vulnerabilities allow attackers to inject client-side scripts into web pages viewed by other users. There are three main types: Stored XSS, Reflected XSS, and DOM-based XSS. Mitigation strategies include input validation, output encoding, and Content Security Policy (CSP) headers.";
    }

    return "That's a great question! Let me help you understand this concept step by step. Could you provide more context about what specific aspect you'd like to learn about?";
  };

  const startVoiceInput = () => {
    setIsListening(true);
    // Simulate voice input
    setTimeout(() => {
      setIsListening(false);
      setInputValue("What is a buffer overflow attack?");
    }, 2000);
  };

  const resetConversation = () => {
    setMessages([
      {
        id: 1,
        type: 'ai',
        content: "Hello! I'm your AI cybersecurity tutor. How can I help you learn today?",
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
             <span className="text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">AI Tutor</span>
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Your personal cybersecurity learning assistant
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Chat Interface */}
          <div className="lg:col-span-3">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="glass-card border-primary/20 h-[600px] flex flex-col">
                {/* Chat Header */}
                <CardHeader className="border-b border-primary/20">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-primary">TerminalBot AI</CardTitle>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={resetConversation}>
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    {tutorModes.map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => setTutorMode(mode.id)}
                        className={`px-3 py-1 rounded-full text-xs font-mono transition-all ${
                          tutorMode === mode.id
                            ? 'bg-primary text-background'
                            : 'bg-card border border-primary/30 text-foreground hover:border-primary/60'
                        }`}
                      >
                        {mode.name}
                      </button>
                    ))}
                  </div>
                </CardHeader>

                {/* Messages */}
                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[80%] p-3 rounded-lg ${
                        message.type === 'user'
                          ? 'bg-primary text-background'
                          : 'bg-card border border-primary/20'
                      }`}>
                        <p className="font-mono text-sm">{message.content}</p>
                        <div className="text-xs opacity-70 mt-1">
                          {message.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="bg-card border border-primary/20 p-3 rounded-lg">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-75"></div>
                          <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-150"></div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </CardContent>

                {/* Input */}
                <div className="border-t border-primary/20 p-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Ask me anything about cybersecurity..."
                      className="flex-1 bg-card border border-primary/30 rounded-lg px-4 py-2 focus:border-primary focus:outline-none font-mono"
                    />
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={startVoiceInput}
                      className={isListening ? 'bg-red-500 text-white' : ''}
                    >
                      <Mic className="h-4 w-4" />
                    </Button>
                    <Button size="icon" onClick={sendMessage}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Questions */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary text-lg">Quick Questions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {quickQuestions.map((question, index) => (
                    <button
                      key={index}
                      onClick={() => setInputValue(question)}
                      className="w-full text-left p-2 text-sm font-mono bg-card/50 rounded border border-primary/20 hover:border-primary/60 transition-colors"
                    >
                      {question}
                    </button>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            {/* Tutor Modes */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary text-lg">Learning Modes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {tutorModes.map((mode) => (
                    <div 
                      key={mode.id}
                      className={`p-3 rounded-lg border transition-all cursor-pointer ${
                        tutorMode === mode.id 
                          ? 'border-primary bg-primary/20' 
                          : 'border-primary/30 hover:border-primary/60'
                      }`}
                      onClick={() => setTutorMode(mode.id)}
                    >
                      <h4 className="font-mono font-bold text-sm">{mode.name}</h4>
                      <p className="text-xs text-muted-foreground">{mode.description}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>

            {/* Features */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary text-lg">Features</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-secondary" />
                    <span className="text-sm font-mono">Voice Input</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-secondary" />
                    <span className="text-sm font-mono">Voice Output</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-secondary" />
                    <span className="text-sm font-mono">Contextual Help</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-secondary" />
                    <span className="text-sm font-mono">Instant Responses</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AITutor;
