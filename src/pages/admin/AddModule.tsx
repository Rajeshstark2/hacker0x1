import React, { useState } from 'react';
import { useForm, useFieldArray, useFormState } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import RichTextEditor from '../../components/RichTextEditor';

const MODULE_TYPES = [
  { value: 'lesson', label: 'Lesson' },
  { value: 'command', label: 'Command' },
  { value: 'drag-drop', label: 'Drag & Drop' },
  { value: 'mcq', label: 'Multiple Choice (MCQ)' },
  { value: 'exam', label: 'Exam' },
];

const QUESTION_TYPES = [
  { value: 'mcq', label: 'Multiple Choice (MCQ)' },
  { value: 'drag-drop', label: 'Drag & Drop' },
  { value: 'command', label: 'Command Task' },
];

interface QuestionData {
  type: string;
  question?: string;
  options?: string[];
  correct?: number;
  items?: string[];
  correctOrder?: string;
  instruction?: string;
  expectedAnswer?: string;
  title?: string;
}

export default function AddModule() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { register, handleSubmit, watch, control, reset, setValue } = useForm({
    defaultValues: {
      title: '',
      type: 'lesson',
      order: 1,
      description: '',
      content: '',
      expectedAnswer: '',
      dragItems: [''],
      correctOrder: [0],
      mcq: { question: '', options: ['', ''], correct: 0 },
      questions: [] as QuestionData[],
    },
  });
  const { errors } = useFormState({ control });
  const moduleType = watch('type');
  const { fetchWithAuth } = useAuth();

  // For drag-drop
  const { fields: dragItems, append: appendDragItem, remove: removeDragItem } = useFieldArray({
    control,
    name: 'dragItems' as any,
  });
  // For MCQ options
  const { fields: mcqOptions, append: appendMcqOption, remove: removeMcqOption } = useFieldArray({
    control,
    name: 'mcq.options' as any,
  });
  // For exam questions
  const { fields: questions, append: appendQuestion, remove: removeQuestion } = useFieldArray({
    control,
    name: 'questions',
  });

  const onSubmit = async (data: any) => {
    setError('');
    setSuccess('');
    
    // Transform exam data to proper format
    if (data.type === 'exam') {
      data.questions = data.questions.map((q: QuestionData) => {
        const question: any = {
          type: q.type,
          question: q.question || q.instruction || q.title,
        };
        
        if (q.type === 'mcq') {
          question.options = q.options || [];
          question.correct = parseInt(q.correct?.toString() || '0');
        } else if (q.type === 'drag-drop') {
          question.items = q.items || [];
          question.correctOrder = q.correctOrder ? q.correctOrder.split(',').map(n => parseInt(n.trim())) : [];
        } else if (q.type === 'command') {
          question.instruction = q.instruction;
          question.expectedAnswer = q.expectedAnswer;
        }
        
        return question;
      });
    }
    
    try {
      await fetchWithAuth(`/api/admin/courses/${courseId}/add-module`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      setSuccess('Module added successfully!');
      setTimeout(() => navigate(`/admin/courses/${courseId}/modules`), 1200);
    } catch (err) {
      setError('Failed to add module');
    }
  };

  const addQuestion = (type: string) => {
    const defaultQuestion: QuestionData = {
      type,
      question: '',
      options: ['', '', '', ''],
      correct: 0,
      items: ['', '', '', ''],
      correctOrder: '0,1,2,3',
      instruction: '',
      expectedAnswer: '',
      title: '',
    };
    appendQuestion(defaultQuestion);
  };

  return (
    <div className="max-w-4xl mx-auto p-8 bg-[#232b39] rounded-lg shadow-lg border border-cyan-400 mt-8">
      <h2 className="text-2xl font-bold text-[#39ff14] mb-6">Add Module</h2>
      {error && <div className="mb-4 p-2 bg-red-900 text-red-300 rounded">{error}</div>}
      {success && <div className="mb-4 p-2 bg-green-900 text-green-300 rounded">{success}</div>}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block font-mono text-cyan-300 mb-1">Module Title</label>
          <input {...register('title', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
        </div>
        <div>
          <label className="block font-mono text-cyan-300 mb-1">Module Type</label>
          <select {...register('type', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400">
            {MODULE_TYPES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block font-mono text-cyan-300 mb-1">Module Order</label>
          <input type="number" {...register('order', { required: true, min: 1 })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
        </div>
        <div>
          <label className="block font-mono text-cyan-300 mb-1">Description/Instructions</label>
          <textarea {...register('description')} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
        </div>
        
        {/* Dynamic fields based on type */}
        {moduleType === 'lesson' && (
          <div>
            <label className="block font-mono text-cyan-300 mb-1">Lesson Content (Markdown or rich text)</label>
            <RichTextEditor
              content={watch('content') || ''}
              onChange={val => setValue('content', val, { shouldValidate: true })}
              placeholder="Write lesson/module content..."
            />
            {errors.content && <div className="text-red-400 mb-2">Content is required</div>}
          </div>
        )}
        
        {moduleType === 'command' && (
          <>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Task Description</label>
              <RichTextEditor
                content={watch('content') || ''}
                onChange={val => setValue('content', val, { shouldValidate: true })}
                placeholder="Write task description..."
                className="mb-3"
              />
              {errors.content && <div className="text-red-400 mb-2">Task description is required</div>}
            </div>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Expected Command/Flag</label>
              <input {...register('expectedAnswer', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
            </div>
          </>
        )}
        
        {moduleType === 'drag-drop' && (
          <>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">List of Items</label>
              {dragItems.map((item, idx) => (
                <div key={item.id} className="flex gap-2 mb-2">
                  <input {...register(`dragItems.${idx}`)} className="flex-1 px-3 py-2 rounded bg-black text-white border border-cyan-400" />
                  <button type="button" onClick={() => removeDragItem(idx)} className="bg-red-700 text-white px-2 rounded">✕</button>
                </div>
              ))}
              <button type="button" onClick={() => appendDragItem('')} className="bg-cyan-700 text-white px-3 py-1 rounded">+ Add Item</button>
            </div>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Expected Correct Order (comma-separated indices, e.g. 0,1,2)</label>
              <input {...register('correctOrder')} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" placeholder="0,1,2" />
            </div>
          </>
        )}
        
        {moduleType === 'mcq' && (
          <>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Question</label>
              <input {...register('mcq.question', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
            </div>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Options</label>
              {mcqOptions.map((item, idx) => (
                <div key={item.id} className="flex gap-2 mb-2">
                  <input {...register(`mcq.options.${idx}`, { required: true })} className="flex-1 px-3 py-2 rounded bg-black text-white border border-cyan-400" />
                  <button type="button" onClick={() => removeMcqOption(idx)} className="bg-red-700 text-white px-2 rounded">✕</button>
                </div>
              ))}
              <button type="button" onClick={() => appendMcqOption('')} className="bg-cyan-700 text-white px-3 py-1 rounded">+ Add Option</button>
            </div>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Correct Option (index)</label>
              <input type="number" {...register('mcq.correct', { required: true, min: 0 })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
            </div>
          </>
        )}
        
        {moduleType === 'exam' && (
          <div className="space-y-6">
            <div className="border border-cyan-400 rounded-lg p-4">
              <h3 className="text-lg font-bold text-[#39ff14] mb-4">Exam Questions</h3>
              
              {/* Questions List */}
              {questions.map((question, qIndex) => (
                <div key={question.id} className="border border-cyan-700 rounded-lg p-4 mb-4 bg-[#181f2a]">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-cyan-400 font-mono">Question {qIndex + 1}</h4>
                    <button 
                      type="button" 
                      onClick={() => removeQuestion(qIndex)}
                      className="bg-red-700 text-white px-2 py-1 rounded text-sm"
                    >
                      Remove
                    </button>
                  </div>
                  
                  {/* Question Type */}
                  <div className="mb-3">
                    <label className="block font-mono text-cyan-300 mb-1">Question Type</label>
                    <select 
                      {...register(`questions.${qIndex}.type`, { required: true })}
                      className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                    >
                      {QUESTION_TYPES.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                  
                  {/* Dynamic fields based on question type */}
                  {watch(`questions.${qIndex}.type`) === 'mcq' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Question</label>
                        <input 
                          {...register(`questions.${qIndex}.question`, { required: true })}
                          className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                          placeholder="Enter your question"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Options</label>
                        {[0, 1, 2, 3].map((optIndex) => (
                          <div key={optIndex} className="flex gap-2 mb-2">
                            <input 
                              {...register(`questions.${qIndex}.options.${optIndex}`, { required: true })}
                              className="flex-1 px-3 py-2 rounded bg-black text-white border border-cyan-400"
                              placeholder={`Option ${optIndex + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Correct Option (0-3)</label>
                        <input 
                          type="number" 
                          {...register(`questions.${qIndex}.correct`, { required: true, min: 0, max: 3 })}
                          className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                        />
                      </div>
                    </div>
                  )}
                  
                  {watch(`questions.${qIndex}.type`) === 'drag-drop' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Title</label>
                        <input 
                          {...register(`questions.${qIndex}.title`, { required: true })}
                          className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                          placeholder="Drag and drop title"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Items to Arrange</label>
                        {[0, 1, 2, 3].map((itemIndex) => (
                          <div key={itemIndex} className="flex gap-2 mb-2">
                            <input 
                              {...register(`questions.${qIndex}.items.${itemIndex}`, { required: true })}
                              className="flex-1 px-3 py-2 rounded bg-black text-white border border-cyan-400"
                              placeholder={`Item ${itemIndex + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Correct Order (comma-separated, e.g. 0,1,2,3)</label>
                        <input 
                          {...register(`questions.${qIndex}.correctOrder`, { required: true })}
                          className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                          placeholder="0,1,2,3"
                        />
                      </div>
                    </div>
                  )}
                  
                  {watch(`questions.${qIndex}.type`) === 'command' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Instruction</label>
                        <RichTextEditor
                          content={watch(`questions.${qIndex}.instruction`) || ''}
                          onChange={val => setValue(`questions.${qIndex}.instruction`, val, { shouldValidate: true })}
                          placeholder="Enter the command task instruction..."
                          className="mb-3"
                        />
                        {errors.questions?.[qIndex]?.instruction && (
                          <div className="text-red-400 mb-2">Instruction is required</div>
                        )}
                      </div>
                      <div>
                        <label className="block font-mono text-cyan-300 mb-1">Expected Answer</label>
                        <input 
                          {...register(`questions.${qIndex}.expectedAnswer`, { required: true })}
                          className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                          placeholder="Expected command or keyword"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
              
              {/* Add Question Buttons */}
              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={() => addQuestion('mcq')}
                  className="bg-blue-600 text-white px-4 py-2 rounded font-mono"
                >
                  + Add MCQ
                </button>
                <button 
                  type="button" 
                  onClick={() => addQuestion('drag-drop')}
                  className="bg-green-600 text-white px-4 py-2 rounded font-mono"
                >
                  + Add Drag-Drop
                </button>
                <button 
                  type="button" 
                  onClick={() => addQuestion('command')}
                  className="bg-purple-600 text-white px-4 py-2 rounded font-mono"
                >
                  + Add Command
                </button>
              </div>
            </div>
          </div>
        )}
        
        <div className="flex gap-4 mt-6">
          <button type="submit" className="bg-[#39ff14] text-black px-6 py-2 rounded font-mono font-bold shadow hover:bg-[#00ffff] transition-all">Save Module</button>
          <button type="button" onClick={() => navigate(-1)} className="bg-gray-700 text-white px-6 py-2 rounded font-mono font-bold shadow hover:bg-gray-600 transition-all">Cancel</button>
        </div>
      </form>
    </div>
  );
} 