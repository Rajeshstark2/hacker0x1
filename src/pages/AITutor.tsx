import { useState, useRef, useEffect } from 'react';
import {
  PaperAirplaneIcon as Send,
  MicrophoneIcon as Mic,
  SpeakerWaveIcon as Volume2,
  ArrowPathIcon as RotateCcw,
  QuestionMarkCircleIcon as HelpCircle,
  BoltIcon as Zap,
  CogIcon as Settings
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useCubes } from '@/context/CubesContext';

// Enhanced markdown parser for better formatting
const parseMarkdown = (text: string) => {
  return text
    // Headers (order matters - process longer patterns first)
    .replace(/^#### (.*$)/gm, '<h4 class="text-sm font-semibold text-primary/80 mb-1 mt-2">$1</h4>')
    .replace(/^### (.*$)/gm, '<h3 class="text-base font-semibold text-primary/90 mb-2 mt-3">$1</h3>')
    .replace(/^## (.*$)/gm, '<h2 class="text-lg font-bold text-primary mb-2 mt-4">$1</h2>')
    // Bold text
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-primary">$1</strong>')
    // Code blocks (multiline) - must come before inline code
    .replace(/```([^`]+)```/g, '<pre class="bg-primary/10 text-primary p-3 rounded-lg text-xs font-mono overflow-x-auto mb-2 whitespace-pre-wrap">$1</pre>')
    // Code blocks (inline)
    .replace(/`([^`]+)`/g, '<code class="bg-primary/10 text-primary px-1 py-0.5 rounded text-xs font-mono">$1</code>')
    // Bullet points with proper list structure
    .replace(/^- (.*$)/gm, '<div class="flex items-start mb-1"><span class="text-primary mr-2">•</span><span class="text-sm">$1</span></div>')
    // Numbered lists with proper structure
    .replace(/^(\d+)\. (.*$)/gm, '<div class="flex items-start mb-1"><span class="text-primary mr-2 font-mono text-xs">$1.</span><span class="text-sm">$2</span></div>')
    // Paragraphs (double line breaks)
    .replace(/\n\n/g, '</p><p class="text-sm mb-2 leading-relaxed">')
    // Single line breaks
    .replace(/\n/g, '<br>')
    // Wrap in paragraph tags
    .replace(/^/, '<p class="text-sm mb-2 leading-relaxed">')
    .replace(/$/, '</p>');
};

const AITutor = () => {
  const { fetchWithAuth } = useAuth();
  const { refreshCubes } = useCubes();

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
  const [recognition, setRecognition] = useState<any>(null);
  const [tutorMode, setTutorMode] = useState('beginner');
  const [isTyping, setIsTyping] = useState(false);
  const [usage, setUsage] = useState({
    freeQueriesUsed: 0,
    freeQueriesLimit: 3,
    userCubes: 0,
    cubesPerQuery: 1,
    queriesPerCube: 1,
    currentCubeQueries: 0,
    canUseFree: true
  });
  const [showCubeModal, setShowCubeModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return; // Don't scroll on first render
    }
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    fetchUsageStats();
  }, []);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();

      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = false;
      recognitionInstance.lang = 'en-US';

      recognitionInstance.onstart = () => {
        setIsListening(true);
      };

      recognitionInstance.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        setIsListening(false);
      };

      recognitionInstance.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognitionInstance);
    }
  }, []);

  const fetchUsageStats = async () => {
    try {
      const response = await fetchWithAuth('/api/ai/usage');
      if (response.ok) {
        const data = await response.json();
        setUsage(data);
      }
    } catch (error) {
      console.error('Error fetching usage stats:', error);
    }
  };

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

  const sendMessage = async (forceUseCubes = false) => {
    if (!inputValue.trim()) return;

    // Determine the best query type to use
    const canUseFree = usage.freeQueriesUsed < usage.freeQueriesLimit;
    const hasRemainingCubeQueries = usage.currentCubeQueries > 0;

    let actualUseFreeTier = true;

    if (forceUseCubes) {
      // User explicitly chose to use cubes
      actualUseFreeTier = false;
    } else if (canUseFree) {
      // Use free queries if available
      actualUseFreeTier = true;
    } else if (hasRemainingCubeQueries) {
      // Use remaining cube queries automatically
      actualUseFreeTier = false;
    } else {
      // Need to spend a new cube - show modal
      setShowCubeModal(true);
      return;
    }

    // Check if we have sufficient resources for the chosen method
    if (!actualUseFreeTier && !hasRemainingCubeQueries && usage.userCubes < 1) {
      alert(`Insufficient Cubes: You need 1 cube to get ${usage.queriesPerCube} queries. You have ${usage.userCubes} cubes.`);
      return;
    }

    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      content: inputValue,
      timestamp: new Date()
    };

    const currentInput = inputValue;
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    try {
      // Call the AI API
      const response = await fetchWithAuth('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: currentInput,
          tutorMode: tutorMode,
          useFreeTier: actualUseFreeTier
        })
      });

      const data = await response.json();

      if (response.status === 402) {
        // Insufficient cubes
        setShowCubeModal(true);
        setMessages(prev => prev.slice(0, -1)); // Remove the user message
        return;
      }

      if (response.ok && data.success) {
        const aiResponse = {
          id: messages.length + 2,
          type: 'ai',
          content: data.response,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiResponse]);
        // Refresh usage stats after successful query
        fetchUsageStats();
        // Refresh cube balance in navbar if cubes were spent
        if (!actualUseFreeTier) {
          refreshCubes();
        }
      } else {
        // Use fallback response if provided
        const fallbackContent = data.fallback || "I'm sorry, I'm having trouble processing your request right now. Please try again later.";
        const aiResponse = {
          id: messages.length + 2,
          type: 'ai',
          content: fallbackContent,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiResponse]);

        if (data.error) {
          console.warn("AI Service Issue: Using fallback response");
        }
      }
    } catch (error) {
      console.error('Error sending message to AI:', error);

      // Fallback response for network errors
      const fallbackResponse = {
        id: messages.length + 2,
        type: 'ai',
        content: "I'm experiencing some technical difficulties right now. Please check your connection and try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, fallbackResponse]);

      console.error("Connection Error: Unable to reach AI service");
    } finally {
      setIsTyping(false);
    }
  };



  const startVoiceInput = () => {
    if (!recognition) {
      alert('Speech recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      try {
        recognition.start();
      } catch (error) {
        console.error('Error starting speech recognition:', error);
        alert('Error starting speech recognition. Please try again.');
      }
    }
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
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-4"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2 section-header">
             AI Tutor
          </h1>
          <p className="text-lg text-muted-foreground font-mono">
            Your personal cybersecurity learning assistant
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Chat Interface */}
          <div className="lg:col-span-4">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="glass-card border-primary/20 h-[calc(100vh-160px)] flex flex-col">
                {/* Chat Header */}
                <CardHeader className="border-b border-primary/20">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-primary">TerminalBot AI</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={resetConversation}
                        title="Reset conversation"
                        className="hover:bg-cyber-green hover:text-black hover:border-cyber-green transition-all duration-300"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSettings(true)}
                        title="Settings"
                        className="hover:bg-cyber-green hover:text-black hover:border-cyber-green transition-all duration-300"
                      >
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
                      <div className={`max-w-[90%] p-4 rounded-lg ${
                        message.type === 'user'
                          ? 'bg-primary text-background'
                          : 'bg-card border border-primary/20'
                      }`}>
                        {message.type === 'user' ? (
                          <p className="font-mono text-sm">{message.content}</p>
                        ) : (
                          <div
                            className="prose prose-sm max-w-none [&>p]:mb-2 [&>h2]:mt-4 [&>h2]:mb-2 [&>h3]:mt-3 [&>h3]:mb-2 [&>h4]:mt-2 [&>h4]:mb-1"
                            dangerouslySetInnerHTML={{
                              __html: parseMarkdown(message.content)
                            }}
                          />
                        )}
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
                <div className="border-t border-primary/20 p-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Ask me anything about cybersecurity..."
                      className="flex-1 bg-card border border-primary/30 rounded-lg px-3 py-2 text-sm focus:border-primary focus:outline-none font-mono"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={startVoiceInput}
                      className={isListening ? 'bg-red-500 text-white animate-pulse' : 'hover:bg-primary/10'}
                      title={isListening ? 'Click to stop recording' : 'Click to start voice input'}
                    >
                      <Mic className={`h-4 w-4 ${isListening ? 'animate-pulse' : ''}`} />
                    </Button>
                    <Button size="icon" onClick={() => sendMessage()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Quick Questions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader className="pb-3">
                  <CardTitle className="text-primary text-base">Quick Questions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  {quickQuestions.map((question, index) => (
                    <button
                      key={index}
                      onClick={() => setInputValue(question)}
                      className="w-full text-left p-2 text-xs font-mono bg-card/50 rounded border border-primary/20 hover:border-primary/60 transition-colors"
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
                <CardHeader className="pb-3">
                  <CardTitle className="text-primary text-base">Learning Modes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  {tutorModes.map((mode) => (
                    <div
                      key={mode.id}
                      className={`p-2 rounded-lg border transition-all cursor-pointer ${
                        tutorMode === mode.id
                          ? 'border-primary bg-primary/20'
                          : 'border-primary/30 hover:border-primary/60'
                      }`}
                      onClick={() => setTutorMode(mode.id)}
                    >
                      <h4 className="font-mono font-bold text-xs">{mode.name}</h4>
                      <p className="text-xs text-muted-foreground leading-tight">{mode.description}</p>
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
                <CardHeader className="pb-3">
                  <CardTitle className="text-primary text-base">Features</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  <div className="flex items-center gap-2">
                    <Mic className="h-3 w-3 text-secondary" />
                    <span className="text-xs font-mono">Voice Input</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-3 w-3 text-secondary" />
                    <span className="text-xs font-mono">Voice Output</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-3 w-3 text-secondary" />
                    <span className="text-xs font-mono">Contextual Help</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-secondary" />
                    <span className="text-xs font-mono">Instant Responses</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Usage Stats */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader className="pb-3">
                  <CardTitle className="text-primary text-base">Daily Usage</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-mono">Free Queries</span>
                      <span className="text-xs text-primary font-bold">
                        {usage.freeQueriesUsed}/{usage.freeQueriesLimit}
                      </span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all duration-300"
                        style={{
                          width: `${(usage.freeQueriesUsed / usage.freeQueriesLimit) * 100}%`
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-mono">Your Cubes</span>
                    <span className="text-xs text-yellow-400 font-bold">{usage.userCubes}</span>
                  </div>
                  {usage.currentCubeQueries > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-mono">Remaining Queries</span>
                      <span className="text-xs text-green-400 font-bold">{usage.currentCubeQueries} left</span>
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">
                    {usage.queriesPerCube} quer{usage.queriesPerCube !== 1 ? 'ies' : 'y'} per cube
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Cube Modal */}
      {showCubeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-white mb-4">Need More Queries?</h3>
            <p className="text-gray-300 mb-4">
              You've used all {usage.freeQueriesLimit} free queries for today.
              Spend 1 cube to get {usage.queriesPerCube} more queries.
            </p>
            <div className="bg-gray-700 p-3 rounded mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-300">Queries per cube:</span>
                <span className="text-yellow-400 font-bold">{usage.queriesPerCube} quer{usage.queriesPerCube !== 1 ? 'ies' : 'y'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-300">Your cubes:</span>
                <span className="text-yellow-400 font-bold">{usage.userCubes}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCubeModal(false)}
                className="flex-1 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-500 transition-colors"
              >
                Cancel
              </button>
              {usage.userCubes >= 1 ? (
                <button
                  onClick={() => {
                    setShowCubeModal(false);
                    sendMessage(true);
                  }}
                  className="flex-1 px-4 py-2 bg-primary text-black rounded hover:bg-primary/80 transition-colors font-bold"
                >
                  Use 1 Cube ({usage.queriesPerCube} quer{usage.queriesPerCube !== 1 ? 'ies' : 'y'})
                </button>
              ) : (
                <button
                  onClick={() => {
                    setShowCubeModal(false);
                    window.location.href = '/purchase-cubes';
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors"
                >
                  Buy Cubes
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-primary/30 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-primary">AI Tutor Settings</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSettings(false)}
              >
                ✕
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Tutor Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {tutorModes.map((mode) => (
                    <Button
                      key={mode.id}
                      variant={tutorMode === mode.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setTutorMode(mode.id)}
                      className="text-xs"
                    >
                      {mode.name}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Speech Recognition
                </label>
                <div className="text-sm text-muted-foreground">
                  {recognition ? (
                    <span className="text-green-500">✓ Available</span>
                  ) : (
                    <span className="text-red-500">✗ Not supported in this browser</span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Usage Statistics
                </label>
                <div className="text-sm space-y-1">
                  <div>Free queries: {usage.freeQueriesUsed}/{usage.freeQueriesLimit}</div>
                  <div>Current cubes: {usage.userCubes}</div>
                  <div>Querys per cube: {usage.queriesPerCube}</div>
                </div>
              </div>

              <div className="pt-4 border-t border-primary/20">
                <Button
                  variant="outline"
                  onClick={resetConversation}
                  className="w-full"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset Conversation
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AITutor;
