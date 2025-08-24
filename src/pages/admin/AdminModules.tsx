import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import {
  PlusIcon as Plus,
  PencilIcon as Edit,
  TrashIcon as Trash2,
  BookOpenIcon as BookOpen,
  CpuChipIcon as Brain,
  CodeBracketIcon as Code,
  DocumentTextIcon as FileText,
  VideoCameraIcon as Video
} from '@heroicons/react/24/outline';
import { useNavigate, useParams } from 'react-router-dom';
import EditExamModal from './EditExamModal';
import LegacyExamModal from './LegacyExamModal';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import RichTextEditor from '../../components/RichTextEditor';

const initialModuleForm = {
  title: '',
  description: '',
  order: 1,
  xpReward: 0,
};

const initialLessonForm = {
  title: '',
  content: '',
  type: 'text',
  duration: 0,
  order: 1,
};

const initialExamForm = {
  title: '',
  description: '',
  type: 'quiz',
  passingScore: 70,
  timeLimit: 30,
  questions: [],
};

// Sortable Module Item Component
const SortableModuleItem = ({ module, onEdit, onDelete, onAddLesson, onAddExam, onDeleteLesson, getLessonIcon }: any) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: module._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            {...attributes}
            {...listeners}
            className="text-gray-400 hover:text-green-400 cursor-grab active:cursor-grabbing p-1"
            title="Drag to reorder"
          >
            <GripVertical className="h-5 w-5" />
          </button>
          <div>
            <h3 className="text-xl font-bold section-header mb-2">{module.title}</h3>
            <p className="text-muted-foreground font-mono">{module.description}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span>Order: {module.order}</span>
              <span>Type: {module.type}</span>
              <span>XP: {module.xpReward}</span>
              {module.type === 'exam' && (
                <span className="text-cyan-400">Questions: {module.questions?.length || 0}</span>
              )}
              {module.type !== 'exam' && (
                <span>Lessons: {module.lessons?.length || 0}</span>
              )}
              {module.exam && <span className="text-cyan-400">Has Exam</span>}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onEdit(module)} className="text-cyber-green hover:text-cyber-green/80">
            <Edit className="h-4 w-4" />
          </button>
          <button onClick={() => onDelete(module._id)} className="text-red-400 hover:text-red-300">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Module Content based on type */}
      {module.type === 'exam' ? (
        <>
          {/* Exam Summary */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-lg font-semibold text-white">Exam</h4>
              <button onClick={() => onAddExam(module)} className="text-cyber-green hover:text-cyber-green/80 text-sm font-mono">
                <Brain className="h-3 w-3 inline mr-1" />
                Edit Exam
              </button>
            </div>
            <div className="bg-black/20 border border-cyber-green/30 rounded-lg p-3">
              <div className="font-mono text-sm mb-2">{module.title}</div>
              <div className="text-xs text-muted-foreground">
                {module.questions?.length || 0} questions • Pass: {module.passingScore || 70}% • Time: {module.timeLimit || 30}min
              </div>
            </div>
          </div>

          {/* Exam Questions */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-lg font-semibold text-white">Exam Questions</h4>
            </div>
            <div className="space-y-2">
              {module.questions?.map((question: any, qIndex: number) => (
                <div key={qIndex} className="bg-black/20 border border-green-400/30 rounded p-3">
                  <div 
                    className="font-mono text-sm mb-1"
                    dangerouslySetInnerHTML={{ __html: `Q${qIndex + 1}: ${question.question || question.instruction}` }}
                  />
                  <div className="text-xs text-muted-foreground">
                    Type: {question.type} • Points: {question.points || 1}
                  </div>
                </div>
              ))}
              {(!module.questions || module.questions.length === 0) && (
                <div className="text-muted-foreground font-mono text-sm">No questions yet</div>
              )}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Lessons */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-lg font-semibold text-white">Lessons</h4>
              <button onClick={() => onAddLesson(module)} className="text-[#39ff14] hover:text-[#00ffff] text-sm font-mono">
                <Plus className="h-3 w-3 inline mr-1" />
                Add Lesson
              </button>
            </div>
            <div className="space-y-2">
              {module.lessons?.map((lesson: any, lIndex: number) => (
                <div key={lIndex} className="bg-black/20 border border-green-400/30 rounded p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getLessonIcon(lesson.type)}
                      <div>
                        <div className="font-mono text-sm mb-1">{lesson.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {lesson.type} • {lesson.duration}min • Order: {lesson.order}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => onAddLesson(module, lesson, lIndex)} className="text-cyan-400 hover:text-[#39ff14] text-xs">
                        Edit
                      </button>
                      <button onClick={() => onDeleteLesson(module._id, lIndex)} className="text-red-400 hover:text-red-600 text-xs">
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {(!module.lessons || module.lessons.length === 0) && (
                <div className="text-muted-foreground font-mono text-sm">No lessons yet</div>
              )}
            </div>
          </div>

          {/* Exam */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-lg font-semibold text-white">Exam</h4>
              <button onClick={() => onAddExam(module)} className="text-[#39ff14] hover:text-[#00ffff] text-sm font-mono">
                <Brain className="h-3 w-3 inline mr-1" />
                {module.exam ? 'Edit Exam' : 'Add Exam'}
              </button>
            </div>
            {module.exam ? (
              <div className="bg-black/20 border border-green-400/30 rounded p-3">
                <div className="font-mono text-sm">{module.exam.title}</div>
                <div className="text-xs text-muted-foreground">
                  {module.exam.type} • {module.exam.questions?.length || 0} questions • 
                  Pass: {module.exam.passingScore}% • Time: {module.exam.timeLimit}min
                </div>
              </div>
            ) : (
              <div className="text-muted-foreground font-mono text-sm">No exam configured</div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default function AdminModules() {
  const { courseId: urlCourseId } = useParams();
  const [courses, setCourses] = useState([]);
  const [modules, setModules] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editExamModalOpen, setEditExamModalOpen] = useState(false);
  const [legacyExamModalOpen, setLegacyExamModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [selectedModule, setSelectedModule] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [error, setError] = useState('');
  const [editingLessonIndex, setEditingLessonIndex] = useState<number | null>(null);
  
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({ defaultValues: initialModuleForm });
  const { register: registerLesson, handleSubmit: handleSubmitLesson, reset: resetLesson, setValue: setValueLesson, watch: watchLesson, formState: { errors: lessonErrors } } = useForm({ defaultValues: initialLessonForm });
  const { register: registerExam, handleSubmit: handleSubmitExam, reset: resetExam, setValue: setValueExam, formState: { errors: examErrors } } = useForm({ defaultValues: initialExamForm });

  const navigate = useNavigate();
  const { fetchWithAuth } = useAuth();

  // Add local state for lesson-end question fields inside AdminModules
  const [questionText, setQuestionText] = useState('');
  const [questionAnswer, setQuestionAnswer] = useState('');
  const [cubeReward, setCubeReward] = useState(0);
  const [xpReward, setXpReward] = useState(0);
  const [questionHint, setQuestionHint] = useState('');

  // Set selectedCourse from URL params if available
  useEffect(() => {
    if (urlCourseId && !selectedCourse) {
      setSelectedCourse(urlCourseId);
    }
  }, [urlCourseId, selectedCourse]);

  // Fetch courses and modules
  useEffect(() => {
    setLoading(true);
    fetchWithAuth('/api/courses')
      .then(res => res.json())
      .then(data => setCourses(data))
      .catch(() => setError('Failed to load courses'))
      .finally(() => setLoading(false));
  }, [fetchWithAuth]);

  useEffect(() => {
    if (selectedCourse) {
      fetchWithAuth(`/api/modules/course/${selectedCourse}`)
        .then(res => res.json())
        .then(data => setModules(data))
        .catch(() => setError('Failed to load modules'));
    } else {
      setModules([]);
    }
  }, [selectedCourse, fetchWithAuth]);

  // Open modal for add/edit
  const openModal = (module = null) => {
    setEditId(module?._id || null);
    if (module) {
      reset(module);
    } else {
      reset(initialModuleForm);
    }
    setModalOpen(true);
  };

  const openLessonModal = (module, lesson = null, lessonIndex = null) => {
    setSelectedModule(module);
    setEditingLessonIndex(lessonIndex);
    if (lesson) {
      resetLesson(lesson);
      // Map from lesson schema fields (questionText, correctAnswer, cubeReward, xpReward, hint)
      setQuestionText(lesson.questionText || '');
      setQuestionAnswer(lesson.correctAnswer || '');
      setCubeReward(lesson.cubeReward || 0);
      setXpReward(lesson.xpReward || 0);
      setQuestionHint(lesson.hint || '');
    } else {
      resetLesson(initialLessonForm);
      setQuestionText('');
      setQuestionAnswer('');
      setCubeReward(0);
      setXpReward(0);
      setQuestionHint('');
    }
    setLessonModalOpen(true);
  };

  const openExamModal = (module) => {
    setSelectedModule(module);
    if (module.type === 'exam') {
      // Use EditExamModal for new exam modules
      setEditExamModalOpen(true);
    } else {
      // Use LegacyExamModal for lesson modules
      setLegacyExamModalOpen(true);
    }
  };

  // Add/Edit module
  const onSubmit = async (formData: any) => {
    setError('');
    try {
      // Ensure numeric fields are properly typed
      const moduleData = {
        ...formData,
        order: Number(formData.order),
        xpReward: Number(formData.xpReward),
        courseId: selectedCourse
      };

      if (editId) {
        await fetchWithAuth(`/api/modules/${editId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(moduleData)
        });
      } else {
        await fetchWithAuth('/api/modules', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(moduleData)
        });
      }
      setModalOpen(false);
      // Refresh modules
      const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
      const modulesData = await res.json();
      setModules(modulesData);
    } catch {
      setError('Failed to save module');
    }
  };

  // Add/Edit lesson
  const onSubmitLesson = async (lessonFormData: any) => {
    setError('');
    try {
      if (selectedModule.type === 'exam') {
        setError('Cannot add lessons to exam modules. Exam modules use questions instead.');
        return;
      }
      const lessonData = {
        ...lessonFormData,
        duration: Number(lessonFormData.duration),
        order: Number(lessonFormData.order)
      };
      if (editingLessonIndex !== null) {
        await fetchWithAuth(`/api/modules/${selectedModule._id}/lessons/${editingLessonIndex}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lessonData)
        });
      } else {
        await fetchWithAuth(`/api/modules/${selectedModule._id}/lessons`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lessonData)
        });
      }
      if (questionText) {
        await fetchWithAuth(`/api/modules/${selectedModule._id}/lessons/${editingLessonIndex !== null ? editingLessonIndex : (lessonData.order || 1) - 1}/question`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: questionText,
            answer: questionAnswer,
            cubeReward,
            xpReward,
            hint: questionHint
          })
        });
      }
      setLessonModalOpen(false);
      setEditingLessonIndex(null);
      const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
      const modulesData = await res.json();
      setModules(modulesData);
    } catch (err: any) {
      console.error('Error submitting lesson:', err);
      if (err.response?.message) {
        setError(`Failed to save lesson: ${err.response.message}`);
      } else {
        setError('Failed to save lesson. Please check the console for details.');
      }
    }
  };

  // Add/Edit exam
  const onSubmitExam = async (examFormData) => {
    setError('');
    try {
      if (selectedModule.type === 'exam') {
        // Update exam module with new questions structure
        await fetchWithAuth(`/api/modules/${selectedModule._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...selectedModule,
            questions: examFormData.questions || []
          })
        });
      } else {
        // Legacy exam structure
        await fetchWithAuth(`/api/modules/${selectedModule._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...selectedModule,
            exam: examFormData
          })
        });
      }
      setExamModalOpen(false);
      // Refresh modules
      const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
      const modulesData = await res.json();
      setModules(modulesData);
    } catch {
      setError('Failed to save exam');
    }
  };

  // Delete module
  const handleDelete = async (id) => {
    try {
      await fetchWithAuth(`/api/modules/${id}`, {
        method: 'DELETE'
      });
      setConfirmDelete(null);
      // Refresh modules
      const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
      const data = await res.json();
      setModules(data);
    } catch {
      setError('Failed to delete module');
    }
  };

  // Delete lesson
  const handleDeleteLesson = async (moduleId, lessonIndex) => {
    try {
      await fetchWithAuth(`/api/modules/${moduleId}/lessons/${lessonIndex}`, {
        method: 'DELETE'
      });
      // Refresh modules
      const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
      const data = await res.json();
      setModules(data);
    } catch {
      setError('Failed to delete lesson');
    }
  };

  // Create sample modules
  const createSampleModules = async () => {
    if (!selectedCourse) return;
    setError('');
    try {
      await fetchWithAuth(`/api/modules/sample/${selectedCourse}`, {
        method: 'POST'
      });
      // Refresh modules
      const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
      const data = await res.json();
      setModules(data);
    } catch {
      setError('Failed to create sample modules');
    }
  };

  const filteredModules = modules.filter(m =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    m.description.toLowerCase().includes(search.toLowerCase())
  );

  const getLessonIcon = (type) => {
    switch (type) {
      case 'text': return <FileText className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      case 'interactive': return <Code className="h-4 w-4" />;
      default: return <BookOpen className="h-4 w-4" />;
    }
  };

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Handle drag end
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = modules.findIndex((module) => module._id === active.id);
      const newIndex = modules.findIndex((module) => module._id === over?.id);

      const newModules = arrayMove(modules, oldIndex, newIndex);
      setModules(newModules);

      // Update module orders in backend
      try {
        const updates = newModules.map((module, index) => ({
          id: module._id,
          order: index + 1
        }));

        await Promise.all(
          updates.map(async update => 
            await fetchWithAuth(`/api/modules/${update.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ order: update.order })
            })
          )
        );

        console.log('Module order updated successfully');
      } catch (error) {
        console.error('Error updating module order:', error);
        setError('Failed to update module order');
      }
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold section-header">Module Management</h2>
        {selectedCourse && (
          <button
            onClick={() => navigate(`/admin/courses/${selectedCourse}/add-module`)}
            className="bg-cyber-green text-black px-6 py-3 rounded-lg font-mono font-bold shadow-lg hover:bg-cyber-green/80 transition-all duration-300 transform hover:scale-105"
          >
            ➕ Add Module
          </button>
        )}
      </div>

      {/* Course Selection */}
      <div className="mb-6">
        <label className="block text-cyber-green mb-2 font-mono text-sm">📚 Select Course</label>
        <select 
          value={selectedCourse} 
          onChange={e => setSelectedCourse(e.target.value)}
          className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green w-full md:w-64"
        >
          <option value="">Choose a course...</option>
          {courses.map(course => (
            <option key={course._id} value={course._id}>{course.title}</option>
          ))}
        </select>
      </div>

      {selectedCourse && (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2">
            <input 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              className="bg-black border border-green-400 rounded px-3 py-2 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
              placeholder="Search modules..." 
            />
          </div>

          {loading ? (
            <div className="text-cyan-400 font-mono">Loading...</div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={filteredModules.map(module => module._id)}
                strategy={verticalListSortingStrategy}
              >
            <div className="space-y-4">
              {filteredModules.map(module => (
                    <SortableModuleItem
                      key={module._id}
                      module={module}
                      onEdit={openModal}
                      onDelete={setConfirmDelete}
                      onAddLesson={openLessonModal}
                      onAddExam={openExamModal}
                      onDeleteLesson={handleDeleteLesson}
                      getLessonIcon={getLessonIcon}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </>
      )}

      {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}

      {/* Module Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="bg-[#2C2C2C] border border-cyber-green/50 rounded-xl p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto modal-scroll">
            <h3 className="text-xl font-bold section-header mb-4">{editId ? 'Edit Module' : 'Add New Module'}</h3>
            
            <label className="block text-green-400 mb-1">Title</label>
            <input {...register('title', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.title && <div className="text-red-400 mb-2">Title is required</div>}
            
            <label className="block text-green-400 mb-1">Description</label>
            <RichTextEditor
              content={watch('description') || ''}
              onChange={val => setValue('description', val, { shouldValidate: true })}
              placeholder="Write module description..."
              className="mb-3"
            />
            {errors.description && <div className="text-red-400 mb-2">Description is required</div>}
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-green-400 mb-1">Order</label>
                <input 
                  type="number" 
                  {...register('order', { required: true, min: 1, valueAsNumber: true })} 
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" 
                />
                {errors.order && <div className="text-red-400 mb-2">Order is required</div>}
              </div>
              <div>
                <label className="block text-green-400 mb-1">XP Reward</label>
                <input 
                  type="number" 
                  {...register('xpReward', { min: 0, valueAsNumber: true })} 
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" 
                />
              </div>
            </div>
            
            <div className="flex gap-2 mt-6">
              <button type="submit" className="flex-1 bg-[#39ff14] text-black px-4 py-2 rounded font-mono font-bold">
                {editId ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={() => setModalOpen(false)} className="flex-1 bg-gray-600 text-white px-4 py-2 rounded font-mono">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lesson Modal */}
      {lessonModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmitLesson(onSubmitLesson)} className="bg-[#2C2C2C] border border-cyber-green/50 rounded-xl p-8 w-full max-w-4xl shadow-2xl relative max-h-[90vh] overflow-y-auto modal-scroll">
            <h3 className="text-xl font-bold section-header mb-4">Add/Edit Lesson</h3>
            
            <label className="block text-green-400 mb-1">Title</label>
            <input {...registerLesson('title', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {lessonErrors.title && <div className="text-red-400 mb-2">Title is required</div>}
            
            <label className="block text-green-400 mb-1">Content</label>
            <RichTextEditor
              content={watchLesson('content') || ''}
              onChange={val => setValueLesson('content', val, { shouldValidate: true })}
              placeholder="Write lesson content..."
              className="mb-3"
            />
            {lessonErrors.content && <div className="text-red-400 mb-2">Content is required</div>}
            
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div>
                <label className="block text-green-400 mb-1">Type</label>
                <select {...registerLesson('type')} className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono">
                  <option value="text">Text</option>
                  <option value="video">Video</option>
                  <option value="interactive">Interactive</option>
                </select>
              </div>
              <div>
                <label className="block text-green-400 mb-1">Duration (min)</label>
                <input 
                  type="number" 
                  {...registerLesson('duration', { min: 0, valueAsNumber: true })} 
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" 
                />
              </div>
              <div>
                <label className="block text-green-400 mb-1">Order</label>
                <input 
                  type="number" 
                  {...registerLesson('order', { required: true, min: 1, valueAsNumber: true })} 
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" 
                />
                {lessonErrors.order && <div className="text-red-400 mb-2">Order is required</div>}
              </div>
            </div>

            {/* Lesson-End Question Fields */}
            <div className="mt-6 p-4 bg-[#181f2a] border border-cyan-400 rounded-lg">
              <div className="font-bold text-cyan-300 mb-2">Lesson-End Question (Optional)</div>
              <div className="mb-2">
                <label className="block font-mono text-cyan-300 mb-1">Question Text</label>
                <input value={questionText} onChange={e => setQuestionText(e.target.value)} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" placeholder="Enter the question to ask at the end of this lesson..." />
              </div>
              <div className="mb-2">
                <label className="block font-mono text-cyan-300 mb-1">Correct Answer</label>
                <input value={questionAnswer} onChange={e => setQuestionAnswer(e.target.value)} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" placeholder="Enter the correct answer..." />
              </div>
              <div className="mb-2 flex gap-4">
                <div className="flex-1">
                  <label className="block font-mono text-cyan-300 mb-1">Cube Reward</label>
                  <input type="number" min="0" value={cubeReward} onChange={e => setCubeReward(Number(e.target.value))} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" placeholder="e.g. 1" />
                </div>
                <div className="flex-1">
                  <label className="block font-mono text-cyan-300 mb-1">XP Reward</label>
                  <input type="number" min="0" value={xpReward} onChange={e => setXpReward(Number(e.target.value))} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" placeholder="e.g. 10" />
                </div>
              </div>
              <div className="mb-2">
                <label className="block font-mono text-cyan-300 mb-1">Hint (optional)</label>
                <input value={questionHint} onChange={e => setQuestionHint(e.target.value)} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" placeholder="Enter a hint for the question (optional)..." />
              </div>
            </div>
            
            <div className="flex gap-2 mt-6">
              <button type="submit" className="flex-1 bg-[#39ff14] text-black px-4 py-2 rounded font-mono font-bold">
                Save Lesson
              </button>
              <button type="button" onClick={() => {
                setLessonModalOpen(false);
                setEditingLessonIndex(null);
              }} className="flex-1 bg-gray-600 text-white px-4 py-2 rounded font-mono">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Exam Modal */}
      {examModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmitExam(onSubmitExam)} className="bg-[#2C2C2C] border border-cyber-green/50 rounded-xl p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto modal-scroll">
            <h3 className="text-xl font-bold section-header mb-4">Add/Edit Exam</h3>
            
            <label className="block text-green-400 mb-1">Title</label>
            <input {...registerExam('title', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {examErrors.title && <div className="text-red-400 mb-2">Title is required</div>}
            
            <label className="block text-green-400 mb-1">Type</label>
            <select {...registerExam('type', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono">
              <option value="">Select type...</option>
              <option value="quiz">Quiz</option>
              <option value="practical">Practical</option>
            </select>
            {examErrors.type && <div className="text-red-400 mb-2">Type is required</div>}
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-green-400 mb-1">Passing Score (%)</label>
                <input type="number" {...registerExam('passingScore', { required: true, min: 0, max: 100, valueAsNumber: true })} className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
                {examErrors.passingScore && <div className="text-red-400 mb-2">Passing score is required</div>}
              </div>
              <div>
                <label className="block text-green-400 mb-1">Time Limit (min)</label>
                <input type="number" {...registerExam('timeLimit', { min: 1, valueAsNumber: true })} className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
              </div>
            </div>
            
            <div className="flex gap-2 mt-6">
              <button type="submit" className="flex-1 bg-[#39ff14] text-black px-4 py-2 rounded font-mono font-bold">
                Save Exam
              </button>
              <button type="button" onClick={() => setExamModalOpen(false)} className="flex-1 bg-gray-600 text-white px-4 py-2 rounded font-mono">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Exam Modal */}
      {editExamModalOpen && selectedModule && (
        <EditExamModal 
          module={selectedModule}
          onClose={() => setEditExamModalOpen(false)}
          onSave={async () => {
            setEditExamModalOpen(false);
            // Refresh modules
            const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
            const data = await res.json();
            setModules(data);
          }}
        />
      )}

      {/* Legacy Exam Modal */}
      {legacyExamModalOpen && selectedModule && (
        <LegacyExamModal 
          module={selectedModule}
          onClose={() => setLegacyExamModalOpen(false)}
          onSave={async () => {
            setLegacyExamModalOpen(false);
            // Refresh modules
            const res = await fetchWithAuth(`/api/modules/course/${selectedCourse}`);
            const data = await res.json();
            setModules(data);
          }}
        />
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-[#2C2C2C] border border-red-400/50 rounded-xl p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-red-400 mb-4">Confirm Delete</h3>
            <p className="text-white mb-6">Are you sure you want to delete this module? This action cannot be undone.</p>
            <div className="flex gap-2">
              <button onClick={() => handleDelete(confirmDelete)} className="flex-1 bg-red-600 text-white px-4 py-2 rounded font-mono">
                Delete
              </button>
              <button onClick={() => setConfirmDelete(null)} className="flex-1 bg-gray-600 text-white px-4 py-2 rounded font-mono">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 