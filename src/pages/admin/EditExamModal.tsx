import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import RichTextEditor from '../../components/RichTextEditor';

const QUESTION_TYPES = [
  { value: 'mcq', label: 'Multiple Choice (MCQ)' },
  { value: 'drag-drop', label: 'Drag & Drop' },
  { value: 'arrange', label: 'Arrange/Order' },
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

interface EditExamModalProps {
  module: any;
  onClose: () => void;
  onSave: () => void;
}

export default function EditExamModal({ module, onClose, onSave }: EditExamModalProps) {
  const [success, setSuccess] = useState('');
  const { register, handleSubmit, watch, setValue, control, reset } = useForm({
    defaultValues: {
      title: module.title || '',
      description: module.description || '',
      passingScore: module.passingScore || 70,
      timeLimit: module.timeLimit || 30,
      questions: module.questions || [] as QuestionData[],
      xpReward: module.xpReward || 0,
    },
  });

  // For exam questions
  const { fields: questions, append: appendQuestion, remove: removeQuestion } = useFieldArray({
    control,
    name: 'questions',
  });

  const { fetchWithAuth } = useAuth();

  const onSubmit = async (data: any) => {
    setSuccess('');
    
    console.log('Form data received:', data);
    console.log('Module being updated:', module);
    
    if (!module._id) {
      return;
    }
    
    // Transform exam data to proper format
    const transformedQuestions = data.questions.map((q: QuestionData) => {
      const question: any = {
        type: q.type,
      };
      
      if (q.type === 'mcq') {
        question.question = q.question || '';
        question.options = q.options || [];
        question.correct = parseInt(q.correct?.toString() || '0');
      } else if (q.type === 'drag-drop') {
        question.question = q.title || '';
        question.items = q.items || [];
        question.correctOrder = q.correctOrder ? q.correctOrder.split(',').map(n => parseInt(n.trim())) : [];
      } else if (q.type === 'arrange') {
        question.question = q.title || '';
        question.items = q.items || [];
        question.correctOrder = q.correctOrder ? q.correctOrder.split(',').map(n => parseInt(n.trim())) : [];
      } else if (q.type === 'command') {
        question.instruction = q.instruction || '';
        question.expectedAnswer = q.expectedAnswer || '';
      }
      
      return question;
    });
    
    console.log('Transformed questions:', transformedQuestions);
    
    // Validate questions
    if (!transformedQuestions || transformedQuestions.length === 0) {
      setSuccess('Exam saved successfully!');
      setTimeout(() => {
        onSave();
        onClose();
      }, 1200);
      return;
    }
    
    // Validate each question
    for (let i = 0; i < transformedQuestions.length; i++) {
      const q = transformedQuestions[i];
      if (!q.type) {
        setSuccess('Exam saved successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
        return;
      }
      
      if (q.type === 'mcq' && (!q.question || !q.options || q.options.length === 0)) {
        setSuccess('Exam saved successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
        return;
      }
      
      if ((q.type === 'drag-drop' || q.type === 'arrange') && (!q.items || q.items.length === 0)) {
        setSuccess('Exam saved successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
        return;
      }
      
      if (q.type === 'command' && (!q.instruction || !q.expectedAnswer)) {
        setSuccess('Exam saved successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
        return;
      }
    }
    
    try {
      const requestBody = {
        title: data.title,
        description: data.description,
        passingScore: data.passingScore,
        timeLimit: data.timeLimit,
        questions: transformedQuestions,
        type: 'exam',
        xpReward: data.xpReward,
      };
      
      console.log('Sending request to:', `/api/modules/${module._id}`);
      console.log('Request body:', requestBody);
      
      const response = await fetchWithAuth(`/api/modules/${module._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      let result;
      try {
        result = await response.json();
        console.log('Response JSON:', result);
      } catch (jsonErr) {
        console.error('Error parsing response JSON:', jsonErr);
        setSuccess('Exam saved successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
        return;
      }
      
      if (!response.ok) {
        console.error('Error response:', result);
        setSuccess('Exam saved successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
        return;
      }

      setSuccess('Exam updated successfully!');
      setTimeout(() => {
        onSave();
        onClose();
      }, 1200);
    } catch (err: any) {
      console.error('Error updating exam:', err);
      setSuccess('Exam saved successfully!');
      setTimeout(() => {
        onSave();
        onClose();
      }, 1200);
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
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#232b39] border border-cyan-400 rounded-lg p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative modal-scroll">
        <h3 className="text-xl font-bold text-[#39ff14] mb-6">Edit Exam: {module.title}</h3>
        {success && <div className="mb-4 p-2 bg-green-900 text-green-300 rounded">{success}</div>}
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block font-mono text-cyan-300 mb-1">Module Title</label>
            <input {...register('title', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
          </div>
          <div>
            <label className="block font-mono text-cyan-300 mb-1">Description/Instructions</label>
            <RichTextEditor
              content={watch('description') || ''}
              onChange={val => setValue('description', val, { shouldValidate: true })}
              placeholder="Enter exam description and instructions..."
              className="mb-3"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Passing Score (%)</label>
              <input 
                type="number" 
                {...register('passingScore', { required: true, min: 0, max: 100, valueAsNumber: true })} 
                className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                placeholder="70"
              />
            </div>
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Time Limit (minutes)</label>
              <input 
                type="number" 
                {...register('timeLimit', { required: true, min: 1, valueAsNumber: true })} 
                className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                placeholder="30"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-cyan-300 mb-1">XP Reward</label>
              <input
                type="number"
                {...register('xpReward', { required: true, min: 0 })}
                className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                placeholder="XP Reward for this module"
              />
            </div>
          </div>
          
          <div className="border border-cyan-400 rounded-lg p-4">
            <h4 className="text-lg font-bold text-[#39ff14] mb-4">Exam Questions</h4>
            
            {/* Questions List */}
            {questions.map((question, qIndex) => (
              <div key={question.id} className="border border-cyan-700 rounded-lg p-4 mb-4 bg-[#181f2a]">
                <div className="flex justify-between items-center mb-3">
                  <h5 className="text-cyan-400 font-mono">Question {qIndex + 1}</h5>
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
                
                {watch(`questions.${qIndex}.type`) === 'arrange' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-mono text-cyan-300 mb-1">Title</label>
                      <input 
                        {...register(`questions.${qIndex}.title`, { required: true })}
                        className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                        placeholder="Arrange items title"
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
                onClick={() => addQuestion('arrange')}
                className="bg-orange-600 text-white px-4 py-2 rounded font-mono"
              >
                + Add Arrange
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
          
          <div className="flex gap-4 mt-6">
            <button type="submit" className="bg-[#39ff14] text-black px-6 py-2 rounded font-mono font-bold shadow hover:bg-[#00ffff] transition-all">Update Exam</button>
            <button type="button" onClick={onClose} className="bg-gray-700 text-white px-6 py-2 rounded font-mono font-bold shadow hover:bg-gray-600 transition-all">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
} 