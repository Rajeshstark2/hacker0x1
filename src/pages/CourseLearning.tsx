import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  CheckCircle, 
  Circle, 
  Lock, 
  Terminal, 
  BookOpen, 
  Award, 
  Clock, 
  Zap,
  ArrowLeft,
  ArrowRight,
  Code,
  FileText,
  Video,
  Brain,
  Trophy,
  AlertCircle,
  Star as StarIcon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import CourseRatingModal from '@/components/CourseRatingModal';

interface Lesson {
  title: string;
  content: string;
  type: 'text' | 'video' | 'interactive';
  duration: number;
  order: number;
  completed: boolean;
}

interface Exam {
  title: string;
  description: string;
  type: 'quiz' | 'command' | 'arrange' | 'multiple_choice';
  questions: Array<{
    question: string;
    type: 'text' | 'command' | 'arrange' | 'multiple_choice';
    options?: string[];
    correctAnswer: string;
    explanation: string;
    points: number;
  }>;
  passingScore: number;
  timeLimit: number;
}

interface Module {
  _id: string;
  title: string;
  description: string;
  order: number;
  type: 'lesson' | 'exam';
  lessons?: Lesson[];
  questions?: Array<{
    type: 'mcq' | 'drag-drop' | 'command';
    question?: string;
    instruction?: string;
    title?: string;
    options?: string[];
    correct?: number;
    items?: string[];
    correctOrder?: number[];
    expectedAnswer?: string;
  }>;
  exam?: Exam; // Legacy support
  isCompleted: boolean;
  xpReward: number;
}

interface Course {
  _id: string;
  title: string;
  instructor: string;
  description: string;
  thumbnail: string;
  xp: number;
  price?: string;
  cubeCost?: number;
  certificate?: {
    enabled: boolean;
    // Add other certificate fields if needed
  };
}

interface UserProgress {
  _id: string;
  userId: string;
  courseId: string;
  moduleProgress: Array<{
    moduleId: Module;
    completed: boolean;
    completedAt?: string;
    lessonProgress: Array<{
      lessonIndex: number;
      completed: boolean;
      completedAt?: string;
    }>;
    examResult?: {
      score: number;
      passed: boolean;
      completedAt: string;
      answers: Array<{
        questionIndex: number;
        answer: string;
        correct: boolean;
      }>;
    };
  }>;
  overallProgress: number;
  currentModule: number;
  currentLesson: number;
  xpEarned: number;
}

const CubeIcon = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <g filter="url(#glow)">
      <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#80FF00" strokeWidth="2" fill="#101c11"/>
      <path d="M12 22V12" stroke="#80FF00" strokeWidth="2"/>
      <path d="M21 7L12 12L3 7" stroke="#80FF00" strokeWidth="2"/>
    </g>
    <defs>
      <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#80FF00"/>
      </filter>
    </defs>
  </svg>
);

const CourseLearning = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user, updateCubeBalance, updateUnlockedCourses, fetchWithAuth, refreshUserData } = useAuth();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showExam, setShowExam] = useState(false);
  const [examAnswers, setExamAnswers] = useState<string[]>([]);
  const [examTimeLeft, setExamTimeLeft] = useState(0);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examResult, setExamResult] = useState<any>(null);
  const [showHints, setShowHints] = useState<boolean[]>([]);
  const [hintUsage, setHintUsage] = useState<number[]>([]);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [hasRated, setHasRated] = useState(false);
  const [courseRating, setCourseRating] = useState<{ average: number, count: number }>({ average: 0, count: 0 });
  // Add state to control exam result modal
  const [showExamResult, setShowExamResult] = useState(false);
  const [lastExamResult, setLastExamResult] = useState<any>(null);

  // Add this function after state declarations
  const handleContinueNoExam = () => {
    if (currentModuleIndex < modules.length - 1) {
      setCurrentModuleIndex(currentModuleIndex + 1);
      setCurrentLessonIndex(0);
      setShowExam(false);
      setExamSubmitted(false);
      setExamAnswers([]);
      setExamTimeLeft(0);
    } else {
      // Only redirect if course is fully complete
      if (userProgress && userProgress.overallProgress === 100) {
      navigate('/success-course-completion', {
        state: {
          courseTitle: course?.title,
          hasCertificate: !!course?.certificate?.enabled,
          courseId: course?._id,
          score: lastExamResult?.score || 0,
          cubes: lastExamResult?.cubes || 0,
          xp: lastExamResult?.xp || 0
        }
      });
      }
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    loadCourseData();
  }, [courseId, user]);

  // Debug: Log when component mounts
  useEffect(() => {
    console.log('=== COURSE LEARNING COMPONENT MOUNTED ===');
    console.log('Course ID:', courseId);
    console.log('User:', user);
    console.log('Current module index:', currentModuleIndex);
    console.log('Current lesson index:', currentLessonIndex);
  }, []);

  // Debug logging for progress changes
  useEffect(() => {
    if (userProgress) {
      console.log('User progress updated:', {
        overallProgress: userProgress.overallProgress,
        xpEarned: userProgress.xpEarned,
        moduleProgress: (userProgress.moduleProgress || []).map(mp => ({
          moduleId: mp.moduleId._id,
          completed: mp.completed,
          examResult: mp.examResult
        }))
      });
    }
  }, [userProgress]);

  // Auto-advance to next module when current module is completed
  useEffect(() => {
    if (userProgress && modules.length > 0 && currentModuleIndex < modules.length) {
      const currentModule = modules[currentModuleIndex];
      const currentModuleProgress = (userProgress.moduleProgress || []).find(mp => 
        mp.moduleId._id === currentModule._id
      );
      // Only auto-advance if NOT on the last module
      if (currentModuleProgress?.completed && currentModuleIndex < modules.length - 1) {
        console.log(`Module ${currentModuleIndex} completed, advancing to next module`);
        setCurrentModuleIndex(currentModuleIndex + 1);
        setCurrentLessonIndex(0);
        setShowExam(false);
      }
    }
  }, [userProgress, modules, currentModuleIndex]);

  // Ensure proper state synchronization after data loading
  useEffect(() => {
    if (userProgress && modules.length > 0 && !loading) {
      console.log('=== STATE SYNCHRONIZATION ===');
      console.log('Current module index:', currentModuleIndex);
      console.log('Current lesson index:', currentLessonIndex);
      console.log('Total modules:', modules.length);
      
      // Validate current module index
      if (currentModuleIndex >= modules.length) {
        console.log('Invalid module index, resetting to 0');
        setCurrentModuleIndex(0);
        setCurrentLessonIndex(0);
      }
      
      // Validate current lesson index
      const currentModule = modules[currentModuleIndex];
      if (currentModule && currentModule.lessons && currentLessonIndex >= currentModule.lessons.length) {
        console.log('Invalid lesson index, resetting to 0');
        setCurrentLessonIndex(0);
      }
      
      console.log('=== END STATE SYNCHRONIZATION ===');
    }
  }, [userProgress, modules, loading, currentModuleIndex, currentLessonIndex]);

  // Fetch course rating when course loads
  useEffect(() => {
    if (course) {
      fetchWithAuth(`/api/courses/${course._id}/ratings`).then(async res => {
        const data = await res.json();
        setCourseRating({ average: data.average, count: data.count });
      });
    }
  }, [course, fetchWithAuth]);

  const loadCourseData = async () => {
    try {
      // Reset states to clear previous user's data
      setCourse(null);
      setModules([]);
      setUserProgress(null);
      setCurrentModuleIndex(0);
      setCurrentLessonIndex(0);
      setShowExam(false);
      setExamAnswers([]);
      setExamTimeLeft(0);
      setExamSubmitted(false);
      setExamResult(null);
      setShowHints([]);
      setHintUsage([]);

      setLoading(true);
      setError('');

      // Load course data
      const courseResponse = await fetchWithAuth(`/api/courses/${courseId}`);
      const courseData = await courseResponse.json();
      setCourse(courseData);

      // Load modules
      const modulesResponse = await fetchWithAuth(`/api/modules/course/${courseId}`);
      const modulesData = await modulesResponse.json();
      setModules(modulesData);

      // Load or create user progress
      const progressResponse = await fetchWithAuth(`/api/progress/course/${courseId}?userId=${user._id}`);
      const progressData = await progressResponse.json();
      setUserProgress(progressData);

      // Use improved restoreProgress logic
      setTimeout(() => restoreProgress(), 0);

    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to load course data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const markLessonComplete = async (moduleId: string, lessonIndex: number) => {
    try {
      const response = await fetchWithAuth(`/api/progress/lesson/${moduleId}/${lessonIndex}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user._id })
      });
      const data = await response.json();
      // Fetch latest progress and restore
      const res = await fetchWithAuth(`/api/progress/course/${courseId}/user/${user._id}/overall`);
      const progress = await res.json();
      setUserProgress(progress);
      restoreProgress();
      console.log('Lesson marked complete:', data);
    } catch (err) {
      console.error('Failed to mark lesson complete:', err);
    }
  };

  const startExam = () => {
    const currentModule = modules[currentModuleIndex];
    if (currentModule?.type === 'exam' && currentModule?.questions) {
      // New exam structure
      setExamTimeLeft(30 * 60); // Default 30 minutes for new exams
      setExamAnswers(new Array(currentModule.questions.length).fill(''));
      setShowExam(true);
      setExamSubmitted(false);
    } else if (currentModule?.exam) {
      // Legacy exam structure
      setExamTimeLeft(currentModule.exam.timeLimit * 60); // Convert to seconds
      setExamAnswers(new Array(currentModule.exam.questions.length).fill(''));
      setShowExam(true);
      setExamSubmitted(false);
    }
  };

  const submitExam = async () => {
    try {
      if (!user || !user._id) {
        console.error('User not authenticated');
        alert('You must be logged in to submit the exam.');
        return null;
      }
      const currentModule = modules[currentModuleIndex];
      if (!currentModule) {
        console.error('No current module found');
        alert('No current module found.');
        return null;
      }
      let examData;
      if (currentModule?.type === 'exam' && currentModule?.questions) {
        examData = {
          userId: user._id,
          moduleId: currentModule._id,
          questions: currentModule.questions,
          answers: examAnswers
        };
      } else if (currentModule?.exam) {
        examData = {
          userId: user._id,
          answers: examAnswers
        };
      } else {
        console.error('No exam found for module');
        alert('No exam found for this module.');
        return null;
      }
      // Validate that all questions are answered
      const unansweredQuestions = examAnswers.filter((answer, index) => !answer || answer.trim() === '');
      if (unansweredQuestions.length > 0) {
        const msg = `Please answer all questions before submitting. You have ${unansweredQuestions.length} unanswered question(s).`;
        console.log(msg);
        alert(msg);
        return null;
      }
      // Submit exam
      let response;
      let retryCount = 0;
      const maxRetries = 2;
      while (retryCount <= maxRetries) {
        try {
          response = await fetchWithAuth(`/api/progress/exam/${currentModule._id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(examData)
          });
          break;
        } catch (err) {
          retryCount++;
          if (retryCount > maxRetries) throw err;
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
        }
      }
      let data;
      try {
        data = response.data || (await response.json());
      } catch (err) {
        console.error('Failed to parse exam submission response:', err, response);
        alert('Failed to parse exam submission response.');
        return null;
      }
      // Always fetch latest progress and restore
      const res = await fetchWithAuth(`/api/progress/course/${courseId}/user/${user._id}/overall`);
      const progress = await res.json();
      setUserProgress(progress);
      restoreProgress();
      setExamSubmitted(true);
      
      // Update last exam result with XP and cubes data
      const examResultWithRewards = {
        ...data.examResult,
        xp: data.xp,
        cubes: data.cubes
      };
      setLastExamResult(examResultWithRewards);
      setShowExamResult(true);
      setShowExam(false);
      
      // Update user context with new XP and cubes
      if (data.xp !== undefined && data.cubes !== undefined) {
        // Refresh user data to get updated XP and cubes
        await refreshUserData();
      }
      
      return examResultWithRewards;
    } catch (err) {
      console.error('Error submitting exam:', err);
      alert('An error occurred while submitting the exam. Please try again.');
      return null;
    }
  };

  const handleExamSubmit = async () => {
    const result = await submitExam();
    return result;
  };

  const handleModuleNavigation = (moduleIndex: number) => {
    if (canAccessModule(moduleIndex)) {
      console.log(`Navigating to module ${moduleIndex}`);
      setCurrentModuleIndex(moduleIndex);
      setCurrentLessonIndex(0);
      setShowExam(false);
      setExamSubmitted(false);
      setExamAnswers([]);
      setExamTimeLeft(0);
      
      // If the target module is completed, find the first incomplete lesson
      if (userProgress && modules[moduleIndex]) {
        const targetModule = modules[moduleIndex];
        const targetModuleProgress = (userProgress.moduleProgress || []).find(mp => 
          mp.moduleId._id === targetModule._id
        );
        
        if (targetModuleProgress?.completed && targetModule.lessons) {
          // Find first incomplete lesson
          for (let i = 0; i < targetModule.lessons.length; i++) {
            const lessonProgress = (targetModuleProgress.lessonProgress || []).find(lp => 
              lp.lessonIndex === i
            );
            
            if (!lessonProgress?.completed) {
              setCurrentLessonIndex(i);
              console.log(`Set lesson index to ${i} for completed module`);
              break;
            }
          }
        }
      }
    } else {
      console.log(`Cannot access module ${moduleIndex} - previous module not completed`);
    }
  };

  const getCurrentModule = () => modules[currentModuleIndex];
  const getCurrentLesson = () => {
    const module = getCurrentModule();
    return module?.lessons[currentLessonIndex];
  };

  const getModuleProgress = (moduleId: string) => {
    const progress = (userProgress?.moduleProgress || []).find(mp => 
      (typeof mp.moduleId === 'string' ? mp.moduleId : mp.moduleId._id) === moduleId
    );
    return progress;
  };

  const isLessonCompleted = (moduleId: string, lessonIndex: number) => {
    const moduleProgress = getModuleProgress(moduleId);
    const completed = moduleProgress?.lessonProgress.some(lp => 
      lp.lessonIndex === lessonIndex && lp.completed
    ) || false;
    console.log(`Lesson ${lessonIndex} completed for module ${moduleId}:`, completed);
    return completed;
  };

  const isModuleCompleted = (moduleId: string) => {
    const module = modules.find(m => typeof m._id === 'string' ? m._id === moduleId : (m as any)._id === moduleId);
    const moduleProgress = (userProgress?.moduleProgress || []).find(mp => {
      if (typeof mp.moduleId === 'string') return mp.moduleId === moduleId;
      if (mp.moduleId && typeof mp.moduleId === 'object' && '_id' in mp.moduleId) return mp.moduleId._id === moduleId;
      return false;
    });
    if (!module || !moduleProgress) return false;
    // If module has lessons, all must be completed
    const allLessonsCompleted = Array.isArray(module.lessons) && module.lessons.length > 0
      ? module.lessons.every((_, idx) =>
        moduleProgress.lessonProgress?.find(lp => lp.lessonIndex === idx && lp.completed)
        )
      : true;
    // If module has an exam, it must be passed
    const examPassed = module.exam || module.type === 'exam'
      ? !!(moduleProgress.examResult && moduleProgress.examResult.passed)
      : true;
    // Only show tick if both lessons and exam (if present) are completed
    return allLessonsCompleted && examPassed;
  };

  const canAccessModule = (moduleIndex: number) => {
    if (moduleIndex === 0) return true;
    const prevModule = modules[moduleIndex - 1];
    const prevModuleProgress = (userProgress?.moduleProgress || []).find(mp => (typeof mp.moduleId === 'string' ? mp.moduleId : mp.moduleId._id) === prevModule._id);
    // Only unlock if previous module is completed (do not require exam pass)
    return !!(prevModuleProgress && prevModuleProgress.completed);
  };

  const canAccessLesson = (moduleIndex: number, lessonIndex: number) => {
    if (lessonIndex === 0) return canAccessModule(moduleIndex);
    const module = modules[moduleIndex];
    return isLessonCompleted(module._id, lessonIndex - 1);
  };

  // Debug function to log current state
  const logCurrentState = () => {
    console.log('=== CURRENT STATE DEBUG ===');
    console.log('Current module index:', currentModuleIndex);
    console.log('Current lesson index:', currentLessonIndex);
    console.log('Total modules:', modules.length);
    console.log('User progress:', userProgress);
    
    if (modules[currentModuleIndex]) {
      const currentModule = modules[currentModuleIndex];
      const currentModuleProgress = (userProgress?.moduleProgress || []).find(mp => 
        mp.moduleId._id === currentModule._id
      );
      
      console.log('Current module:', {
        id: currentModule._id,
        title: currentModule.title,
        type: currentModule.type,
        lessons: currentModule.lessons?.length || 0,
        completed: currentModuleProgress?.completed,
        examResult: currentModuleProgress?.examResult
      });
      
      if (currentModule.lessons && currentModule.lessons[currentLessonIndex]) {
        const currentLesson = currentModule.lessons[currentLessonIndex];
        const lessonCompleted = isLessonCompleted(currentModule._id, currentLessonIndex);
        
        console.log('Current lesson:', {
          index: currentLessonIndex,
          title: currentLesson.title,
          completed: lessonCompleted
        });
      }
    }
    console.log('=== END DEBUG ===');
  };

  // Improved restoreProgress logic
  const restoreProgress = () => {
    if (!userProgress || modules.length === 0) {
      console.log('No progress data or modules available');
      return;
    }

    // Guard: If current module/lesson is already valid and in-progress, do not reset
    const currentModule = modules[currentModuleIndex];
    const currentModuleProgress = (userProgress.moduleProgress || []).find(mp => {
      if (typeof mp.moduleId === 'string') return mp.moduleId === currentModule._id;
      if (mp.moduleId && typeof mp.moduleId === 'object' && '_id' in mp.moduleId) return mp.moduleId._id === currentModule._id;
      return false;
    });
    if (currentModuleProgress && !currentModuleProgress.completed) {
      // If the current module is not completed, and the lesson index is valid, do not reset
      if (currentModule.lessons && currentLessonIndex < currentModule.lessons.length) {
        return;
      }
    }

    console.log('=== MANUAL PROGRESS RESTORATION ===');

    // Find the first incomplete module
    let targetModuleIndex = 0;
    let foundIncompleteModule = false;
    let foundIncompleteLesson = false;
    let targetLessonIndex = 0;

    for (let i = 0; i < modules.length; i++) {
      const moduleProgress = (userProgress.moduleProgress || []).find(mp => mp.moduleId._id === modules[i]._id);
      if (!moduleProgress?.completed) {
        targetModuleIndex = i;
        foundIncompleteModule = true;
        // Now, find the first incomplete lesson in this module
        const targetModule = modules[i];
        if (targetModule.lessons && targetModule.lessons.length > 0) {
          for (let j = 0; j < targetModule.lessons.length; j++) {
            const lessonProgress = (moduleProgress?.lessonProgress || []).find(lp => lp.lessonIndex === j);
            if (!lessonProgress?.completed) {
              targetLessonIndex = j;
              foundIncompleteLesson = true;
              break;
            }
          }
        }
        break;
      }
    }

    if (!foundIncompleteModule) {
      // All modules complete, go to last lesson of last module
      targetModuleIndex = modules.length - 1;
      setCurrentModuleIndex(targetModuleIndex);
      const lastModule = modules[targetModuleIndex];
      if (lastModule.lessons && lastModule.lessons.length > 0) {
        setCurrentLessonIndex(lastModule.lessons.length - 1);
      } else {
        setCurrentLessonIndex(0);
      }
      console.log('All modules completed, staying on last module/lesson');
      return;
    }

    setCurrentModuleIndex(targetModuleIndex);
    const targetModule = modules[targetModuleIndex];
    const targetModuleProgress = (userProgress.moduleProgress || []).find(mp => mp.moduleId._id === targetModule._id);

    if (targetModule && targetModuleProgress && targetModule.lessons && targetModule.lessons.length > 0) {
      if (foundIncompleteLesson) {
        setCurrentLessonIndex(targetLessonIndex);
        setShowExam(false);
        console.log(`Found incomplete lesson at index ${targetLessonIndex}`);
      } else {
        // All lessons in this module are complete
        // If there's an exam, show it if not passed
        if (targetModule.exam) {
          const examPassed = targetModuleProgress.examResult?.passed;
          if (!examPassed) {
            setShowExam(true);
            setCurrentLessonIndex(targetModule.lessons.length - 1);
            console.log('All lessons complete, showing exam (not passed yet)');
          } else {
            setShowExam(false);
            setCurrentLessonIndex(targetModule.lessons.length - 1);
            console.log('All lessons and exam complete, showing last lesson');
          }
        } else {
          setShowExam(false);
          setCurrentLessonIndex(targetModule.lessons.length - 1);
          console.log('All lessons complete, no exam, showing last lesson');
        }
      }
    } else {
      setCurrentLessonIndex(0);
      setShowExam(false);
      console.log('Set current lesson index to: 0');
    }
    console.log('=== END MANUAL PROGRESS RESTORATION ===');
  }

  // Log state when components change
  useEffect(() => {
    if (userProgress && modules.length > 0) {
      logCurrentState();
    }
  }, [currentModuleIndex, currentLessonIndex, userProgress, modules]);

  const isUnlocked = user && (user.unlockedCourses?.includes(courseId!) || course?.cubeCost === 0);

  const handleRatingSubmit = async (rating: number, feedback: string) => {
    if (!course || !user) return;
    try {
      await fetchWithAuth(`/api/courses/${course._id}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user._id, rating, feedback })
      });
      localStorage.setItem(`course_rated_${course._id}_${user._id}`, '1');
      setHasRated(true);
      setShowRatingModal(false);
      await fetchWithAuth(`/api/courses/${course._id}/ratings`).then(async res => {
        const data = await res.json();
        setCourseRating({ average: data.average, count: data.count });
      });
    } catch (err) {
      console.error('Error submitting rating:', err);
      setShowRatingModal(false);
    }
  };

  // Move LessonQuestion here so it can use fetchWithAuth, user, updateCubeBalance from parent scope
  const LessonQuestion = ({ moduleId, lessonIndex }: { moduleId: string; lessonIndex: number }) => {
    const [question, setQuestion] = useState<any>(null);
    const [answer, setAnswer] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'correct' | 'incorrect' | 'already' | 'error'>('idle');
    const [feedback, setFeedback] = useState('');
    const [reward, setReward] = useState<{ cubes: number; xp: number }>({ cubes: 0, xp: 0 });
    const [showHint, setShowHint] = useState(false);

    useEffect(() => {
      setQuestion(null);
      setAnswer('');
      setStatus('idle');
      setFeedback('');
      setReward({ cubes: 0, xp: 0 });
      setShowHint(false);
      if (!moduleId || lessonIndex === undefined) return;
      fetchWithAuth(`/api/modules/${moduleId}/lessons/${lessonIndex}/question`, {
        headers: { 'x-auth-token': localStorage.getItem('token') }
      })
        .then(async res => {
          const data = await res.json();
          setQuestion(data.question);
        })
        .catch(() => setQuestion(null));
    }, [moduleId, lessonIndex, fetchWithAuth]);

    const handleSubmit = async () => {
      setStatus('loading');
      setFeedback('');
      try {
        const res = await fetchWithAuth(`/api/modules/${moduleId}/lessons/${lessonIndex}/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-auth-token': localStorage.getItem('token') },
          body: JSON.stringify({ answer })
        });
        const data = await res.json();
        if (data.correct) {
          setStatus('correct');
          setFeedback('Correct!');
          setReward({ cubes: data.cubesRewarded, xp: data.xpRewarded });
          if (data.cubesRewarded > 0) updateCubeBalance(user.cubes + data.cubesRewarded);
        } else {
          setStatus('incorrect');
          setFeedback('Incorrect. Try again!');
        }
        if (data.rewardGiven && data.cubesRewarded > 0) updateCubeBalance(user.cubes + data.cubesRewarded);
      } catch (err: any) {
        if (err.response?.data?.message?.includes('Already answered')) {
          setStatus('already');
          setFeedback('You have already answered and received the reward for this question.');
        } else {
          setStatus('error');
          setFeedback('Error submitting answer.');
        }
      }
    };

    if (!question || !question.text) return null;

    return (
      <div className="mt-8 p-6 bg-[#181f2a] border border-primary/30 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          {question.cubeReward > 0 && (
            <span className="flex items-center gap-1 text-green-400 font-mono text-sm bg-green-500/10 px-2 py-1 rounded">
              +{question.cubeReward} <CubeIcon size={16} />
            </span>
          )}
          {question.xpReward > 0 && (
            <span className="flex items-center gap-1 text-yellow-400 font-mono text-sm bg-yellow-500/10 px-2 py-1 rounded">
              +{question.xpReward} XP
            </span>
          )}
        </div>
        <div 
          className="font-mono text-white text-base mb-2"
          dangerouslySetInnerHTML={{ __html: question.text }}
        />
        {question.hint && (
          <button
            className="text-xs text-yellow-400 underline mb-2"
            onClick={() => setShowHint(h => !h)}
          >
            {showHint ? 'Hide Hint' : 'Show Hint'}
          </button>
        )}
        {showHint && question.hint && (
          <div 
            className="text-sm text-yellow-300 bg-yellow-500/10 border border-yellow-500/30 rounded p-2 mb-2 font-mono"
            dangerouslySetInnerHTML={{ __html: question.hint }}
          />
        )}
        <div className="flex gap-2 items-center mt-2">
          <input
            type="text"
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            disabled={status === 'correct' || status === 'already'}
            placeholder="Submit your answer here..."
            className="flex-1 px-4 py-2 rounded bg-[#232b39] border border-primary/30 text-white font-mono focus:border-primary focus:outline-none"
          />
          <Button
            onClick={handleSubmit}
            disabled={status === 'loading' || status === 'correct' || status === 'already' || !answer.trim()}
            className="font-mono"
          >
            Submit
          </Button>
        </div>
        {feedback && (
          <div className={`mt-2 font-mono text-sm ${status === 'correct' ? 'text-green-400' : status === 'incorrect' ? 'text-red-400' : 'text-yellow-400'}`}>{feedback}</div>
        )}
        {status === 'correct' && (reward.cubes > 0 || reward.xp > 0) && (
          <div className="mt-2 text-green-400 font-mono text-sm flex items-center gap-2">
            You earned
            {reward.cubes > 0 && <span className="flex items-center gap-1"><CubeIcon size={16} /> {reward.cubes} cubes</span>}
            {reward.cubes > 0 && reward.xp > 0 && <span>and</span>}
            {reward.xp > 0 && <span>{reward.xp} XP</span>}
            !
          </div>
        )}
      </div>
    );
  };

  // Progress bar calculation
  const getCourseProgress = () => {
    if (userProgress && userProgress.overallProgress === 100) return 100;
    if (!userProgress || modules.length === 0) return 0;
    let totalUnits = 0; // lessons + 1 exam
    let completedUnits = 0;
    modules.forEach((module, idx) => {
      if (module.lessons) {
        totalUnits += module.lessons.length;
        const moduleProgress = (userProgress.moduleProgress || []).find(mp => {
          if (typeof mp.moduleId === 'string') return mp.moduleId === module._id;
          if (mp.moduleId && typeof mp.moduleId === 'object' && '_id' in mp.moduleId) return mp.moduleId._id === module._id;
          return false;
        });
        if (moduleProgress) {
          completedUnits += (moduleProgress.lessonProgress || []).filter(lp => lp.completed).length;
        }
      }
    });
    // Add 1 for the exam (assume last module is the exam)
    totalUnits += 1;
    const lastModule = modules[modules.length - 1];
    const lastModuleProgress = (userProgress.moduleProgress || []).find(mp => {
      if (typeof mp.moduleId === 'string') return mp.moduleId === lastModule?._id;
      if (mp.moduleId && typeof mp.moduleId === 'object' && '_id' in mp.moduleId) return mp.moduleId._id === lastModule?._id;
      return false;
    });
    const examPassed = lastModuleProgress?.examResult?.passed;
    if (examPassed) completedUnits += 1;
    if (totalUnits === 0) return 0;
    let progress = (completedUnits / totalUnits) * 100;
    const allModulesCompleted = modules.every(m => {
      const mp = (userProgress.moduleProgress || []).find(mp => {
        if (typeof mp.moduleId === 'string') return mp.moduleId === m._id;
        if (mp.moduleId && typeof mp.moduleId === 'object' && '_id' in mp.moduleId) return mp.moduleId._id === m._id;
        return false;
      });
      return mp && mp.completed;
    });
    if (allModulesCompleted && examPassed) progress = 100;
    if (progress > 100) progress = 100;
    return Math.round(progress);
  };

  if (!loading && course && !isUnlocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="bg-[#232b39] border border-yellow-400 rounded-lg p-8 shadow-2xl text-center max-w-md">
          <Lock className="mx-auto mb-4 h-12 w-12 text-yellow-400" />
          <h2 className="text-2xl font-bold text-yellow-400 mb-2">Course Locked</h2>
          <p className="text-white mb-4 font-mono">This is a premium course. Unlock it to access the content.</p>
          <div className="text-lg text-yellow-300 font-mono mb-6">Cube Cost: {course.cubeCost}</div>
          <Button
            className="w-full bg-yellow-500 text-black font-mono hover:bg-yellow-400"
            disabled={user.cubes < course.cubeCost}
            onClick={async () => {
              try {
                const res = await fetchWithAuth(`/api/courses/${courseId}/unlock`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' }
                });
                const data = await res.json();
                updateCubeBalance(data.cubes);
                updateUnlockedCourses(data.unlockedCourses);
                window.location.reload();
              } catch (err: any) {
                console.error('Error unlocking course:', err);
                alert('Failed to unlock course. Please try again.');
              }
            }}
          >
            Unlock with {course.cubeCost} Cubes
          </Button>
          {user.cubes < course.cubeCost && (
            <div className="text-red-400 mt-2 font-mono">Not enough cubes</div>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground font-mono">Loading course...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-muted-foreground font-mono">{error || 'Course not found'}</p>
          <Button onClick={() => navigate('/courses')} className="mt-4">
            Back to Courses
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <Button 
              variant="outline" 
              onClick={() => navigate('/courses')}
              className="font-mono"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Coursesr
            </Button>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">
                {course.title}
              </h1>
              <p className="text-muted-foreground font-mono">by {course.instructor}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-primary">{getCourseProgress()}%</div>
              <div className="text-sm text-muted-foreground font-mono">Complete</div>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-muted rounded-full h-3 mb-4">
            <div 
              className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full transition-all duration-500"
              style={{ width: `${getCourseProgress()}%` }}
            ></div>
          </div>
          
          <div className="flex items-center gap-4 mt-4">
            {(() => {
              // Show rating button only if user passed the last module's exam
              const lastModule = modules[modules.length - 1];
              const lastModuleProgress = (userProgress?.moduleProgress || []).find(mp => mp.moduleId._id === lastModule?._id);
              if (lastModuleProgress?.examResult?.passed) {
                return (
                  <div className="flex items-center gap-2">
                    <button
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 shadow-lg hover:from-yellow-500 hover:to-yellow-700 transition-all font-mono text-black font-bold text-base border-2 border-yellow-300/60"
                      onClick={() => setShowRatingModal(true)}
                    >
                      <StarIcon className="h-5 w-5 text-yellow-800 drop-shadow" />
                      {hasRated ? 'Your Rating' : 'Rate this Course'}
                    </button>
                    <div className="flex items-center gap-1 ml-2">
                      <StarIcon className="h-4 w-4 text-yellow-400" />
                      <span className="text-yellow-200 font-bold">{courseRating.average.toFixed(1)}</span>
                      <span className="text-xs text-yellow-100">({courseRating.count})</span>
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              {showExam ? (
                <motion.div
                  key="exam"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ExamComponent 
                    module={getCurrentModule()}
                    answers={examAnswers}
                    setAnswers={setExamAnswers}
                    onSubmit={handleExamSubmit}
                    timeLeft={examTimeLeft}
                    setTimeLeft={setExamTimeLeft}
                    submitted={examSubmitted}
                    onClose={() => {
                      setShowExamResult(false);
                      setShowExam(false);
                      if (userProgress && userProgress.overallProgress === 100 && lastExamResult?.passed) {
                        navigate('/success-course-completion', {
                          state: {
                            courseTitle: course?.title,
                            hasCertificate: !!course?.certificate?.enabled,
                            courseId: course?._id,
                            score: lastExamResult?.score,
                            cubes: lastExamResult?.cubes || 0,
                            xp: lastExamResult?.xp || 0
                          }
                        });
                      }
                    }}
                    onContinue={handleContinueNoExam}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="lesson"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <LessonComponent 
                    lesson={getCurrentLesson()}
                    module={getCurrentModule()}
                    onComplete={() => {
                      // Only mark the lesson as complete, do NOT auto-advance
                      markLessonComplete(getCurrentModule()._id, currentLessonIndex);
                    }}
                    onNext={() => {
                      if (getCurrentModule().lessons && currentLessonIndex < getCurrentModule().lessons.length - 1) {
                        setCurrentLessonIndex(currentLessonIndex + 1);
                      }
                    }}
                    onPrevious={() => {
                      if (currentLessonIndex > 0) {
                        setCurrentLessonIndex(currentLessonIndex - 1);
                      }
                    }}
                    canGoNext={getCurrentModule().lessons && currentLessonIndex < getCurrentModule().lessons.length - 1}
                    canGoPrevious={currentLessonIndex > 0}
                    currentLessonIndex={currentLessonIndex}
                    completed={isLessonCompleted(getCurrentModule()._id, currentLessonIndex)}
                    onShowExam={() => {
                      // Reset exam state before showing
                      const currentModule = getCurrentModule();
                      let timeLimitSeconds = 30 * 60; // Default 30 minutes
                      if (currentModule?.exam && currentModule.exam.timeLimit) {
                        timeLimitSeconds = currentModule.exam.timeLimit * 60;
                      }
                      setExamTimeLeft(timeLimitSeconds);
                      const questionCount = currentModule?.exam?.questions?.length || currentModule?.questions?.length || 0;
                      setExamAnswers(new Array(questionCount).fill(''));
                      setExamSubmitted(false);
                      setShowExam(true);
                    }}
                  />
                  {/* Lesson-End Question (Cube/XP Reward) */}
                  {getCurrentModule().lessons && getCurrentModule().lessons.length > 0 &&
                    getCurrentLesson() && (
                      <LessonQuestion
                        moduleId={getCurrentModule()._id}
                        lessonIndex={currentLessonIndex}
                      />
                    )
                  }
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sidebar - Module Navigation */}
          <div className="lg:col-span-1">
            <Card className="glass-card border-primary/20 sticky top-24">
              <CardHeader>
                <CardTitle className="text-primary font-mono">Course Modules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Array.isArray(modules) && modules.length > 0 ? (
                  modules.map((module, moduleIdx) => {
                    const moduleProgress = getModuleProgress(module._id);
                    const isCompleted = isModuleCompleted(module._id);
                    const isCurrent = moduleIdx === currentModuleIndex;
                    const canAccess = canAccessModule(moduleIdx);
                    
                    return (
                      <motion.div
                        key={module._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: moduleIdx * 0.1 }}
                      >
                        <div
                          className={`p-4 rounded-lg border transition-all duration-300 ${
                            isCompleted
                              ? 'border-green-500/50 bg-green-500/5 cursor-pointer'
                              : isCurrent
                                ? 'border-primary bg-primary/10 cursor-pointer'
                                : 'border-muted bg-muted/20 opacity-50'
                          }`}
                          onClick={() => {
                            if (isCompleted || isCurrent) {
                              handleModuleNavigation(moduleIdx);
                            }
                          }}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {isCompleted ? (
                                <CheckCircle className="h-5 w-5 text-green-500" />
                              ) : canAccess ? (
                                <Circle className="h-5 w-5 text-primary" />
                              ) : (
                                <Lock className="h-5 w-5 text-muted-foreground" />
                              )}
                              <span className="font-mono text-sm">Module {moduleIdx + 1}</span>
                            </div>
                            {module.xpReward > 0 && (
                              <div className="flex items-center gap-1 text-xs text-yellow-500">
                                <Zap className="h-3 w-3" />
                                <span>{module.xpReward}</span>
                              </div>
                            )}
                          </div>
                          
                          <h4 className="font-semibold text-sm mb-1">{module.title}</h4>
                          <p className="text-xs text-muted-foreground mb-3">{module.description}</p>
                          
                          {/* Lesson Progress */}
                          <div className="space-y-1">
                            {Array.isArray(module.lessons) && module.lessons.length > 0 ? (
                              module.lessons.map((lesson, lessonIndex) => (
                                <div
                                  key={lessonIndex}
                                  className={`flex items-center gap-2 text-xs ${
                                    isLessonCompleted(module._id, lessonIndex) 
                                      ? 'text-green-500' 
                                      : 'text-muted-foreground'
                                  }`}
                                >
                                  {isLessonCompleted(module._id, lessonIndex) ? (
                                    <CheckCircle className="h-3 w-3" />
                                  ) : (
                                    <Circle className="h-3 w-3" />
                                  )}
                                  <span className="truncate">{lesson.title}</span>
                                </div>
                              ))
                            ) : (
                              <div className="text-center text-red-400 font-mono">No lessons found in this module.</div>
                            )}
                            
                            {module.exam && canAccess && (
                              <div className={`flex items-center gap-2 text-xs mt-2 ${
                                moduleProgress?.examResult?.passed 
                                  ? 'text-green-500' 
                                  : moduleProgress?.examResult && (typeof moduleProgress.examResult.score === 'number' || moduleProgress.examResult.completedAt)
                                    ? 'text-red-500' 
                                    : 'text-muted-foreground'
                              }`}>
                                {moduleProgress?.examResult?.passed ? (
                                  <Trophy className="h-3 w-3" />
                                ) : moduleProgress?.examResult && (typeof moduleProgress.examResult.score === 'number' || moduleProgress.examResult.completedAt) ? (
                                  <AlertCircle className="h-3 w-3" />
                                ) : (
                                  <Brain className="h-3 w-3" />
                                )}
                                <span>
                                  {moduleProgress?.examResult?.passed 
                                    ? 'Exam Passed' 
                                    : moduleProgress?.examResult && (typeof moduleProgress.examResult.score === 'number' || moduleProgress.examResult.completedAt)
                                      ? `Exam Failed (${typeof moduleProgress.examResult.score === 'number' && !isNaN(moduleProgress.examResult.score) ? moduleProgress.examResult.score : 0}%)` 
                                      : 'Exam Available'}
                                </span>
                              </div>
                            )}
                            
                            {module.exam && !canAccess && !isModuleCompleted(module._id) && (
                              <div className="flex items-center gap-2 text-xs mt-2 text-muted-foreground">
                                <Lock className="h-3 w-3" />
                                <span>Exam Locked</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="text-center text-red-400 font-mono">No modules found for this course.</div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* Exam Result Modal */}
      {showExamResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[#232b39] border border-primary/30 rounded-lg p-8 max-w-md w-full mx-4">
            <ExamResultComponent
              result={lastExamResult}
              onClose={() => {
                setShowExamResult(false);
                setShowExam(false);
                if (userProgress && userProgress.overallProgress === 100 && lastExamResult?.passed) {
                  navigate('/success-course-completion', {
                    state: {
                      courseTitle: course?.title,
                      hasCertificate: !!course?.certificate?.enabled,
                      courseId: course?._id,
                      score: lastExamResult?.score,
                      cubes: lastExamResult?.cubes || 0,
                      xp: lastExamResult?.xp || 0
                    }
                  });
                }
              }}
              onRetry={() => {
                setShowExamResult(false);
                setShowExam(true);
                setExamSubmitted(false);
                const currentModule = getCurrentModule();
                const questionCount = currentModule?.exam?.questions?.length || currentModule?.questions?.length || 0;
                setExamAnswers(new Array(questionCount).fill(''));
                setShowHints(new Array(questionCount).fill(false));
                setHintUsage(new Array(questionCount).fill(0));
              }}
              courseHasCertificate={!!course?.certificate?.enabled}
            />
          </div>
        </div>
      )}
      <CourseRatingModal
        open={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        onSubmit={handleRatingSubmit}
        courseName={course?.title || ''}
      />
    </div>
  );
};

// Lesson Component
const LessonComponent = ({ 
  lesson, 
  module, 
  onComplete, 
  onNext, 
  onPrevious, 
  canGoNext, 
  canGoPrevious,
  currentLessonIndex,
  completed,
  onShowExam
}: {
  lesson: Lesson;
  module: Module;
  onComplete: () => void;
  onNext: () => void;
  onPrevious: () => void;
  canGoNext: boolean;
  canGoPrevious: boolean;
  currentLessonIndex: number;
  completed: boolean;
  onShowExam: () => void;
}) => {
  // Track completion state based on parent/userProgress
  // const [completed, setCompleted] = useState(false);

  // useEffect(() => {
  //   // If the lesson is already completed in progress, reflect that
  //   setCompleted(lesson.completed);
  // }, [lesson]);

  if (!lesson) {
    return (
      <Card className="glass-card border-primary/20">
        <CardContent className="p-8 text-center">
          <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-bold mb-2">No Lesson Available</h3>
          <p className="text-muted-foreground font-mono">
            This module doesn't have any lessons yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card border-primary/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-primary">{lesson.title}</CardTitle>
            <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono mt-2">
              <div className="flex items-center gap-1">
                {lesson.type === 'text' && <FileText className="h-4 w-4" />}
                {lesson.type === 'video' && <Video className="h-4 w-4" />}
                {lesson.type === 'interactive' && <Code className="h-4 w-4" />}
                <span>{lesson.type}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{lesson.duration} min</span>
              </div>
            </div>
          </div>
          {completed && <CheckCircle className="h-6 w-6 text-green-500" />}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Lesson Content */}
        <div className="prose prose-invert max-w-none">
          <div 
            className="text-muted-foreground leading-relaxed"
            dangerouslySetInnerHTML={{ __html: lesson.content }}
          />
        </div>

        {/* Interactive Terminal for Command Lessons */}
        {lesson.type === 'interactive' && (
          <div className="bg-black border border-primary/30 rounded-lg p-4 font-mono">
            <div className="text-green-500 mb-2">$ Terminal</div>
            <div className="text-muted-foreground">
              {lesson.content.includes('command') ? (
                <div>
                  <p>Execute the following command:</p>
                  <code className="text-primary bg-primary/10 px-2 py-1 rounded">
                    {lesson.content.match(/command:\s*(.+)/)?.[1] || 'No command specified'}
                  </code>
                </div>
              ) : (
                <p>{lesson.content}</p>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between pt-6 border-t border-primary/20">
          {/* Previous Button */}
          <Button 
            variant="outline" 
            onClick={onPrevious}
            disabled={!canGoPrevious}
            className="font-mono"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>
          <div className="flex gap-2">
            {/* Mark Complete: Only marks as complete, does NOT advance */}
            {!completed && (
              <Button 
                onClick={onComplete}
                className="font-mono"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark Complete
              </Button>
            )}
            {/* Next Lesson: Only advances, does NOT mark complete */}
            {module.lessons[currentLessonIndex + 1] && (
              <Button 
                onClick={onNext}
                disabled={!completed} // Only allow if current lesson is completed
                className="font-mono"
              >
                Next Lesson
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}
            {/* Take Exam: Only appears after last lesson, only calls onShowExam */}
            {!module.lessons[currentLessonIndex + 1] && (
              <Button 
                onClick={onShowExam}
                disabled={!completed} // Only allow if last lesson is completed
                className="font-mono"
              >
                Take Exam
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Exam Component
const ExamComponent = ({ 
  module,
  answers, 
  setAnswers, 
  onSubmit, 
  timeLeft, 
  setTimeLeft, 
  submitted, 
  onClose, 
  onContinue
}: {
  module: Module;
  answers: string[];
  setAnswers: (answers: string[]) => void;
  onSubmit: () => void;
  timeLeft: number;
  setTimeLeft: (time: number) => void;
  submitted: boolean;
  onClose: () => void;
  onContinue?: () => void;
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [showHints, setShowHints] = useState<boolean[]>([]);
  const [hintUsage, setHintUsage] = useState<number[]>([]);
  const [examResult, setExamResult] = useState<any>(null);
  const [examError, setExamError] = useState<string>('');

  // Debug: Log examResult changes
  useEffect(() => {
    console.log('ExamComponent - examResult changed:', examResult);
  }, [examResult]);

  // Determine exam data based on module type
  const examData = module?.type === 'exam' && module?.questions 
    ? {
        title: module.title,
        description: module.description,
        questions: module.questions.map((q, index) => ({
          question: q.question || q.instruction || q.title || `Question ${index + 1}`,
          type: q.type,
          options: q.options,
          correct: q.correct,
          items: q.items,
          correctOrder: q.correctOrder,
          expectedAnswer: q.expectedAnswer,
          points: 1 // Default points for new exam structure
        }))
      }
    : module?.exam;

  console.log('ExamComponent - Module:', module);
  console.log('ExamComponent - Exam data:', examData);
  console.log('ExamComponent - Answers:', answers);

  // Initialize hints array
  useEffect(() => {
    if (examData?.questions) {
      setShowHints(new Array(examData.questions.length).fill(false));
      setHintUsage(new Array(examData.questions.length).fill(0));
    }
  }, [examData]);

  const toggleHint = (questionIndex: number) => {
    const newHints = [...showHints];
    const newHintUsage = [...hintUsage];
    
    if (!newHints[questionIndex]) {
      // First time showing hint
      newHintUsage[questionIndex] += 1;
    }
    
    newHints[questionIndex] = !newHints[questionIndex];
    setShowHints(newHints);
    setHintUsage(newHintUsage);
  };

  // Check if this is a lesson module exam (legacy structure)
  const isLessonModuleExam = module?.exam && module?.type !== 'exam';

  // Handle exam submission
  const handleSubmit = async () => {
    setExamError('');
    const unansweredCount = examData.questions.filter((_, index) => !answers[index] || answers[index].trim() === '').length;
    if (unansweredCount > 0) {
      setExamError(`Please answer all questions before submitting. You have ${unansweredCount} unanswered question(s).`);
      return;
    }
    try {
      const result = await onSubmit();
      setExamResult(result);
    } catch (error) {
      console.error('Exam submission failed:', error);
      setExamResult({
        score: 0,
        passed: false,
        correctAnswers: 0,
        totalQuestions: examData?.questions?.length || 0,
        passingScore: 70
      });
    }
  };

  useEffect(() => {
    if (timeLeft > 0 && !submitted) {
      const timer = setInterval(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && !submitted) {
      handleSubmit();
    }
  }, [timeLeft, submitted, setTimeLeft, handleSubmit]);

  if (!examData) {
    return (
      <Card className="glass-card border-primary/20">
        <CardContent className="p-8 text-center">
          <Brain className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-bold mb-2">No Exam Available</h3>
          <p className="text-muted-foreground font-mono">
            This module doesn't have an exam yet.
          </p>
          <Button onClick={onContinue ? onContinue : onClose} className="mt-4">
            Continue
          </Button>
        </CardContent>
      </Card>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderQuestion = (question: any, index: number) => {
    // Handle legacy exam structure
    if (module?.exam) {
      switch (question.type) {
        case 'multiple_choice':
          return (
            <div className="space-y-4">
              <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-primary mb-2">Multiple Choice Question</h4>
                <p className="text-xs text-muted-foreground mb-3">Select the correct answer from the options below:</p>
                <div className="space-y-3">
                  {question.options?.map((option: string, optIndex: number) => (
                    <label key={optIndex} className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-primary/20 hover:bg-primary/5 transition-colors">
                      <input
                        type="radio"
                        name={`question-${index}`}
                        value={option}
                        checked={answers[index] === option}
                        onChange={(e) => {
                          const newAnswers = [...answers];
                          newAnswers[index] = e.target.value;
                          setAnswers(newAnswers);
                        }}
                        className="text-primary"
                      />
                      <span 
                        className="font-mono text-sm"
                        dangerouslySetInnerHTML={{ __html: option }}
                      />
                    </label>
                  ))}
                </div>
                {isLessonModuleExam && (question as any).hint && (
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => toggleHint(index)}
                      className="flex items-center gap-2 px-3 py-2 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded-lg text-sm font-mono hover:bg-yellow-500/30 transition-colors"
                    >
                      💡 {showHints[index] ? 'Hide Hint' : 'Show Hint'}
                    </button>
                  </div>
                )}
                {isLessonModuleExam && showHints[index] && (question as any).hint && (
                  <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <div 
                      className="text-sm text-yellow-400 font-mono"
                      dangerouslySetInnerHTML={{ __html: (question as any).hint }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        
        case 'command':
          return (
            <div className="space-y-4">
              <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-primary mb-2">Command Task</h4>
                <p className="text-xs text-muted-foreground mb-3">Enter the correct command or terminal instruction:</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={answers[index] || ''}
                    onChange={(e) => {
                      const newAnswers = [...answers];
                      newAnswers[index] = e.target.value;
                      setAnswers(newAnswers);
                    }}
                    placeholder="e.g., SELECT * FROM users WHERE id = 1"
                    className="flex-1 p-3 bg-black border border-primary/30 rounded-lg text-white font-mono focus:border-primary focus:outline-none"
                  />
                  {isLessonModuleExam && (question as any).hint && (
                    <button
                      onClick={() => toggleHint(index)}
                      className="px-3 py-3 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded-lg text-sm font-mono hover:bg-yellow-500/30 transition-colors"
                      title="Get a hint"
                    >
                      💡
                    </button>
                  )}
                </div>
                {isLessonModuleExam && showHints[index] && (question as any).hint && (
                  <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <div 
                      className="text-sm text-yellow-400 font-mono"
                      dangerouslySetInnerHTML={{ __html: (question as any).hint }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        
        case 'arrange':
          return (
            <div className="space-y-4">
              <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-primary mb-2">Arrange/Order Items</h4>
                <p className="text-xs text-muted-foreground mb-3">Arrange the items in the correct order (comma-separated numbers):</p>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {question.options?.map((item: string, itemIndex: number) => (
                    <div key={itemIndex} className="bg-muted/20 border border-primary/20 rounded p-2 text-sm font-mono">
                      {itemIndex}: <span dangerouslySetInnerHTML={{ __html: item }} />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={answers[index] || ''}
                    onChange={(e) => {
                      const newAnswers = [...answers];
                      newAnswers[index] = e.target.value;
                      setAnswers(newAnswers);
                    }}
                    placeholder="e.g., 0,1,2,3"
                    className="flex-1 p-3 bg-black border border-primary/30 rounded-lg text-white font-mono focus:border-primary focus:outline-none"
                  />
                  {isLessonModuleExam && (question as any).hint && (
                    <button
                      onClick={() => toggleHint(index)}
                      className="px-3 py-3 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded-lg text-sm font-mono hover:bg-yellow-500/30 transition-colors"
                      title="Get a hint"
                    >
                      💡
                    </button>
                  )}
                </div>
                {isLessonModuleExam && showHints[index] && (question as any).hint && (
                  <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <div 
                      className="text-sm text-yellow-400 font-mono"
                      dangerouslySetInnerHTML={{ __html: (question as any).hint }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        
        case 'text':
        default:
          return (
            <div className="space-y-4">
              <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-primary mb-2">Text Answer</h4>
                <p className="text-xs text-muted-foreground mb-3">Enter your answer in the text box below:</p>
                <div className="flex gap-2">
                  <textarea
                    value={answers[index] || ''}
                    onChange={(e) => {
                      const newAnswers = [...answers];
                      newAnswers[index] = e.target.value;
                      setAnswers(newAnswers);
                    }}
                    placeholder="Enter your detailed answer..."
                    rows={3}
                    className="flex-1 p-3 bg-black border border-primary/30 rounded-lg text-white font-mono focus:border-primary focus:outline-none resize-none"
                  />
                  {isLessonModuleExam && (question as any).hint && (
                    <button
                      onClick={() => toggleHint(index)}
                      className="px-3 py-3 bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded-lg text-sm font-mono hover:bg-yellow-500/30 transition-colors self-start"
                      title="Get a hint"
                    >
                      💡
                    </button>
                  )}
                </div>
                {isLessonModuleExam && showHints[index] && (question as any).hint && (
                  <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <div 
                      className="text-sm text-yellow-400 font-mono"
                      dangerouslySetInnerHTML={{ __html: (question as any).hint }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
      }
    }
    
    // Handle new exam structure (no hints for new exam modules)
    switch (question.type) {
      case 'mcq':
        return (
          <div className="space-y-4">
            <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-primary mb-2">Multiple Choice Question</h4>
              <p className="text-xs text-muted-foreground mb-3">Select the correct answer from the options below:</p>
              <div className="space-y-3">
                {question.options?.map((option: string, optIndex: number) => (
                  <label key={optIndex} className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-primary/20 hover:bg-primary/5 transition-colors">
                    <input
                      type="radio"
                      name={`question-${index}`}
                      value={optIndex.toString()}
                      checked={answers[index] === optIndex.toString()}
                      onChange={(e) => {
                        const newAnswers = [...answers];
                        newAnswers[index] = e.target.value;
                        setAnswers(newAnswers);
                      }}
                      className="text-primary"
                    />
                                          <span 
                        className="font-mono text-sm"
                        dangerouslySetInnerHTML={{ __html: option }}
                      />
                  </label>
                ))}
              </div>
            </div>
          </div>
        );
      
      case 'drag-drop':
        return (
          <div className="space-y-4">
            <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-primary mb-2">Drag & Drop / Arrange Items</h4>
              <p className="text-xs text-muted-foreground mb-3">Arrange the items in the correct order (comma-separated numbers):</p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {question.items?.map((item: string, itemIndex: number) => (
                  <div key={itemIndex} className="bg-muted/20 border border-primary/20 rounded p-2 text-sm font-mono">
                    {itemIndex}: <span dangerouslySetInnerHTML={{ __html: item }} />
                  </div>
                ))}
              </div>
              <input
                type="text"
                value={answers[index] || ''}
                onChange={(e) => {
                  const newAnswers = [...answers];
                  newAnswers[index] = e.target.value;
                  setAnswers(newAnswers);
                }}
                placeholder="e.g., 0,1,2,3"
                className="w-full p-3 bg-black border border-primary/30 rounded-lg text-white font-mono focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        );
      
      case 'command':
        return (
          <div className="space-y-4">
            <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-primary mb-2">Command Task</h4>
              <div 
                className="text-xs text-muted-foreground mb-3"
                dangerouslySetInnerHTML={{ __html: question.instruction }}
              />
              <input
                type="text"
                value={answers[index] || ''}
                onChange={(e) => {
                  const newAnswers = [...answers];
                  newAnswers[index] = e.target.value;
                  setAnswers(newAnswers);
                }}
                placeholder="Enter your command..."
                className="w-full p-3 bg-black border border-primary/30 rounded-lg text-white font-mono focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        );
      
      default:
        return (
          <div className="space-y-4">
            <div className="bg-muted/10 border border-primary/20 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-primary mb-2">Text Answer</h4>
              <p className="text-xs text-muted-foreground mb-3">Enter your answer in the text box below:</p>
              <input
                type="text"
                value={answers[index] || ''}
                onChange={(e) => {
                  const newAnswers = [...answers];
                  newAnswers[index] = e.target.value;
                  setAnswers(newAnswers);
                }}
                placeholder="Enter your answer..."
                className="w-full p-3 bg-black border border-primary/30 rounded-lg text-white font-mono focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        );
    }
  };

  return (
    <Card className="glass-card border-primary/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-primary">{examData.title}</CardTitle>
            <div 
              className="text-muted-foreground font-mono mt-2"
              dangerouslySetInnerHTML={{ __html: examData.description }}
            />
            {isLessonModuleExam && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-yellow-400 font-mono">💡 Hints used: {hintUsage.filter(h => h > 0).length}</span>
                <span className="text-xs text-muted-foreground">|</span>
                <span className="text-xs text-muted-foreground">Total hints available: {examData.questions.filter(q => (q as any).hint).length}</span>
              </div>
            )}
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold font-mono ${
              timeLeft < 60 ? 'text-red-500' : 'text-primary'
            }`}>
              {formatTime(timeLeft)}
            </div>
            <div className="text-sm text-muted-foreground">Time Left</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {!submitted && !examResult ? (
          <>
            {/* Question Navigation */}
            <div className="flex flex-wrap gap-2">
              {examData.questions.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentQuestion(index)}
                  className={`w-10 h-10 rounded text-xs font-mono flex flex-col items-center justify-center ${
                    currentQuestion === index
                      ? 'bg-primary text-background'
                      : answers[index] && answers[index].trim() !== ''
                        ? 'bg-green-500/20 text-green-500 border border-green-500/30'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                  title={`Question ${index + 1}: ${examData.questions[index].type || 'Unknown type'}`}
                >
                  <span>{index + 1}</span>
                  <span className="text-[10px] opacity-70">
                    {examData.questions[index].type?.charAt(0).toUpperCase() || 'Q'}
                  </span>
                </button>
              ))}
            </div>
            
            {/* Progress indicator */}
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Questions answered: {answers.filter(a => a && a.trim() !== '').length} / {examData.questions.length}</span>
              <span>Time remaining: {formatTime(timeLeft)}</span>
            </div>

            {/* Current Question */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Question {currentQuestion + 1} of {examData.questions.length}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground font-mono">
                    {examData.questions[currentQuestion].points || 1} point{(examData.questions[currentQuestion].points || 1) !== 1 ? 's' : ''}
                  </span>
                  <span className="px-2 py-1 bg-primary/20 text-primary text-xs rounded font-mono">
                    {examData.questions[currentQuestion].type?.toUpperCase() || 'QUESTION'}
                  </span>
                </div>
              </div>
              
              <div className="bg-muted/20 border border-primary/20 rounded-lg p-6">
                <div className="mb-4">
                  <div 
                    className="text-lg mb-2"
                    dangerouslySetInnerHTML={{ __html: examData.questions[currentQuestion].question }}
                  />
                  {(examData.questions[currentQuestion] as any).hint && (
                    <div 
                      className="text-sm text-muted-foreground italic"
                      dangerouslySetInnerHTML={{ __html: `💡 ${(examData.questions[currentQuestion] as any).hint}` }}
                    />
                  )}
                </div>
                {renderQuestion(examData.questions[currentQuestion], currentQuestion)}
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6 border-t border-primary/20">
              <Button 
                variant="outline" 
                onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                disabled={currentQuestion === 0}
                className="font-mono"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
              
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={onClose}
                  className="font-mono"
                >
                  Exit Exam
                </Button>
                
                {currentQuestion < examData.questions.length - 1 ? (
                  <Button 
                    onClick={() => setCurrentQuestion(currentQuestion + 1)}
                    className="font-mono"
                  >
                    Next
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit}
                    disabled={examData.questions.some((_, index) => !answers[index] || answers[index].trim() === '')}
                    className="font-mono"
                  >
                    Submit Exam
                    <Award className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center space-y-4">
            <div className="animate-pulse">
              <Award className="h-16 w-16 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-bold">Submitting Exam...</h3>
              <p className="text-muted-foreground font-mono">Please wait while we process your results.</p>
            </div>
          </div>
        )}
      </CardContent>
      {/* Error message for exam submission */}
      {examError && (
        <div className="mt-4 text-red-500 font-mono text-sm text-center">{examError}</div>
      )}
    </Card>
  );
};

// Exam Result Component
const ExamResultComponent = ({ 
  result, 
  onClose, 
  onRetry, 
  courseHasCertificate = false 
}: {
  result: any;
  onClose: () => void;
  onRetry: () => void;
  courseHasCertificate?: boolean;
}) => {
  const navigate = useNavigate();
  console.log('ExamResultComponent - Result:', result);
  
  if (!result) {
    return (
      <div className="text-center space-y-4">
        <Award className="h-16 w-16 text-primary mx-auto" />
        <h3 className="text-xl font-bold">Exam Submitted!</h3>
        <p className="text-muted-foreground font-mono">
          Your answers have been recorded. You'll see your results shortly.
        </p>
        <Button onClick={() => navigate('/courses')} className="font-mono">
          Back to Courses
        </Button>
      </div>
    );
  }

  // Ensure we have valid result data
  const score = result.score || 0;
  const passed = result.passed || false;
  const correctAnswers = result.correctAnswers || 0;
  const totalQuestions = result.totalQuestions || 0;
  const passingScore = result.passingScore || 70;

  return (
    <div className="text-center space-y-6">
      {passed ? (
        <>
          <div className="flex items-center justify-center">
            <div className="relative">
              <Award className="h-20 w-20 text-green-500 mx-auto" />
              <div className="absolute -top-2 -right-2 bg-green-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                ✓
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-green-500 mb-2">Congratulations!</h3>
            <p className="text-lg text-white mb-4">You passed the exam!</p>
            <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 mb-4">
              <div className="text-3xl font-bold text-green-400">{score}%</div>
              <div className="text-sm text-green-300">Score</div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Correct Answers:</span>
                <div className="font-bold text-green-400">{correctAnswers}/{totalQuestions}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Passing Score:</span>
                <div className="font-bold text-green-400">{passingScore}%</div>
              </div>
            </div>
          </div>
          <div className="flex gap-3 justify-center">
            <Button onClick={onClose} className="font-mono">
              Continue
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-center">
            <div className="relative">
              <Award className="h-20 w-20 text-red-500 mx-auto" />
              <div className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                ✗
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-red-500 mb-2">Exam Failed</h3>
            <p className="text-lg text-white mb-4">You need to score higher to pass.</p>
            <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4 mb-4">
              <div className="text-3xl font-bold text-red-400">{score}%</div>
              <div className="text-sm text-red-300">Score</div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm mb-4">
              <div>
                <span className="text-muted-foreground">Correct Answers:</span>
                <div className="font-bold text-red-400">{correctAnswers}/{totalQuestions}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Required Score:</span>
                <div className="font-bold text-red-400">{passingScore}%</div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              You need {passingScore - score}% more to pass.
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button onClick={onRetry} variant="outline" className="font-mono">
              Retry Exam
            </Button>
            <Button onClick={() => navigate('/courses')} className="font-mono">
              Back to Courses
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default CourseLearning; 