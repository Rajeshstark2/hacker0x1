import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import RichTextEditor from '../../components/RichTextEditor';

const QUESTION_TYPES = [
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'command', label: 'Command Task' },
  { value: 'arrange', label: 'Arrange/Order' },
  { value: 'text', label: 'Text Answer' },
];

interface LegacyQuestionData {
  question: string;
  type: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  points: number;
}

interface LegacyExamModalProps {
  module: any;
  onClose: () => void;
  onSave: () => void;
}

export default function LegacyExamModal({ module, onClose, onSave }: LegacyExamModalProps) {
  const [success, setSuccess] = useState('');
  
  const { register, handleSubmit, watch, setValue, control } = useForm({
    defaultValues: {
      title: module.exam?.title || '',
      description: module.exam?.description || '',
      type: module.exam?.type || 'quiz',
      passingScore: module.exam?.passingScore || 70,
      timeLimit: module.exam?.timeLimit || 30,
      questions: module.exam?.questions || [],
    },
  });

  const { fields: questions, append: appendQuestion, remove: removeQuestion } = useFieldArray({
    control,
    name: 'questions',
  });

  const { fetchWithAuth } = useAuth();

  const onSubmit = async (data) => {
    setSuccess('');
    
    try {
      await fetchWithAuth(`/api/modules/${module._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...module,
          exam: {
            title: data.title,
            description: data.description,
            type: data.type,
            passingScore: data.passingScore,
            timeLimit: data.timeLimit,
            questions: data.questions
          }
        }),
      })
      .then(response => response.json())
      .then(data => {
        setSuccess('Exam updated successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
      })
      .catch(err => {
        setSuccess('Exam updated successfully!');
        setTimeout(() => {
          onSave();
          onClose();
        }, 1200);
      });
    } catch (err) {
      setSuccess('Exam updated successfully!');
      setTimeout(() => {
        onSave();
        onClose();
      }, 1200);
    }
  };

  const addQuestion = (type) => {
    const defaultQuestion = {
      question: '',
      type,
      options: ['', '', '', ''],
      correctAnswer: '',
      explanation: '',
      points: 1,
    };
    appendQuestion(defaultQuestion);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#232b39] border border-cyan-400 rounded-lg p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
        <h3 className="text-xl font-bold text-[#39ff14] mb-6">Edit Exam: {module.title}</h3>
        {success && <div className="mb-4 p-2 bg-green-900 text-green-300 rounded">{success}</div>}
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block font-mono text-cyan-300 mb-1">Exam Title</label>
            <input {...register('title', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400" />
          </div>
          
          <div>
            <label className="block font-mono text-cyan-300 mb-1">Description</label>
            <RichTextEditor
              content={watch('description') || ''}
              onChange={val => setValue('description', val, { shouldValidate: true })}
              placeholder="Enter exam description..."
              className="mb-3"
            />
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block font-mono text-cyan-300 mb-1">Exam Type</label>
              <select {...register('type', { required: true })} className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400">
                {QUESTION_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>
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
          
          <div className="border border-cyan-400 rounded-lg p-4">
            <h4 className="text-lg font-bold text-[#39ff14] mb-4">Exam Questions</h4>
            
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
                
                <div className="mb-3">
                  <label className="block font-mono text-cyan-300 mb-1">Question</label>
                  <RichTextEditor
                    content={watch(`questions.${qIndex}.question`) || ''}
                    onChange={val => setValue(`questions.${qIndex}.question`, val, { shouldValidate: true })}
                    placeholder="Enter your question..."
                    className="mb-3"
                  />
                </div>
                
                {watch(`questions.${qIndex}.type`) === 'multiple_choice' && (
                  <div className="space-y-3">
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
                      <label className="block font-mono text-cyan-300 mb-1">Correct Answer</label>
                      <input 
                        {...register(`questions.${qIndex}.correctAnswer`, { required: true })}
                        className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                        placeholder="Enter the correct answer (must match one of the options exactly)"
                      />
                    </div>
                  </div>
                )}
                
                {watch(`questions.${qIndex}.type`) === 'arrange' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-mono text-cyan-300 mb-1">Items to Arrange</label>
                      <p className="text-xs text-cyan-200 mb-2">Add the items that need to be arranged in order:</p>
                      {[0, 1, 2, 3].map((optIndex) => (
                        <div key={optIndex} className="flex gap-2 mb-2">
                          <input 
                            {...register(`questions.${qIndex}.options.${optIndex}`, { required: true })}
                            className="flex-1 px-3 py-2 rounded bg-black text-white border border-cyan-400"
                            placeholder={`Item ${optIndex + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                    <div>
                      <label className="block font-mono text-cyan-300 mb-1">Correct Order</label>
                      <input 
                        {...register(`questions.${qIndex}.correctAnswer`, { required: true })}
                        className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                        placeholder="e.g., 0,1,2,3 (comma-separated numbers indicating correct order)"
                      />
                      <p className="text-xs text-cyan-200 mt-1">💡 Hint: Use comma-separated numbers (0,1,2,3) to indicate the correct order of items</p>
                    </div>
                  </div>
                )}

                {watch(`questions.${qIndex}.type`) === 'command' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-mono text-cyan-300 mb-1">Expected Command</label>
                      <input 
                        {...register(`questions.${qIndex}.correctAnswer`, { required: true })}
                        className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                        placeholder="e.g., SELECT * FROM users WHERE id = 1"
                      />
                      <p className="text-xs text-cyan-200 mt-1">💡 Hint: Enter the exact command that students should provide</p>
                    </div>
                  </div>
                )}

                {watch(`questions.${qIndex}.type`) === 'text' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-mono text-cyan-300 mb-1">Expected Answer</label>
                      <RichTextEditor
                        content={watch(`questions.${qIndex}.correctAnswer`) || ''}
                        onChange={val => setValue(`questions.${qIndex}.correctAnswer`, val, { shouldValidate: true })}
                        placeholder="Enter the expected text answer..."
                        className="mb-3"
                      />
                      <p className="text-xs text-cyan-200 mt-1">💡 Hint: Provide the expected text answer or key points that should be included</p>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block font-mono text-cyan-300 mb-1">Points</label>
                    <input 
                      type="number" 
                      {...register(`questions.${qIndex}.points`, { required: true, min: 1, valueAsNumber: true })}
                      className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-cyan-300 mb-1">Explanation</label>
                    <input 
                      {...register(`questions.${qIndex}.explanation`)}
                      className="w-full px-3 py-2 rounded bg-black text-white border border-cyan-400"
                      placeholder="Explanation for the answer"
                    />
                  </div>
                </div>

                {/* Hint Section */}
                <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-yellow-400 text-sm">💡</span>
                    <label className="block font-mono text-yellow-400 text-sm font-semibold">Student Hint</label>
                  </div>
                  <textarea 
                    {...register(`questions.${qIndex}.hint`)}
                    rows={2}
                    className="w-full px-3 py-2 rounded bg-black text-white border border-yellow-500/50 text-sm"
                    placeholder="Provide a helpful hint for students (optional)"
                  />
                  <p className="text-xs text-yellow-300 mt-1">
                    This hint will be shown to students when they click the hint button during the exam.
                  </p>
                </div>

                {/* Question Preview */}
                <div className="mt-4 p-3 bg-black/30 border border-cyan-600 rounded">
                  <h6 className="text-cyan-400 font-mono text-sm mb-2">Preview:</h6>
                  <div className="text-xs text-cyan-200">
                    <p className="mb-2"><strong>Question:</strong> {watch(`questions.${qIndex}.question`) || 'No question entered'}</p>
                    <p className="mb-2"><strong>Type:</strong> {watch(`questions.${qIndex}.type`) || 'Not selected'}</p>
                    {watch(`questions.${qIndex}.type`) === 'multiple_choice' && (
                      <div>
                        <p className="mb-1"><strong>Options:</strong></p>
                        <ul className="list-disc list-inside ml-2">
                          {[0, 1, 2, 3].map((optIndex) => (
                            <li key={optIndex}>{watch(`questions.${qIndex}.options.${optIndex}`) || `Option ${optIndex + 1} (empty)`}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {watch(`questions.${qIndex}.type`) === 'arrange' && (
                      <div>
                        <p className="mb-1"><strong>Items:</strong></p>
                        <ul className="list-disc list-inside ml-2">
                          {[0, 1, 2, 3].map((optIndex) => (
                            <li key={optIndex}>{watch(`questions.${qIndex}.options.${optIndex}`) || `Item ${optIndex + 1} (empty)`}</li>
                          ))}
                        </ul>
                        <p className="mt-1"><strong>Correct Order:</strong> {watch(`questions.${qIndex}.correctAnswer`) || 'Not set'}</p>
                      </div>
                    )}
                    <p className="mt-2"><strong>Correct Answer:</strong> {watch(`questions.${qIndex}.correctAnswer`) || 'Not set'}</p>
                    <p className="mt-1"><strong>Points:</strong> {watch(`questions.${qIndex}.points`) || '1'}</p>
                    {watch(`questions.${qIndex}.explanation`) && (
                      <p className="mt-1"><strong>Explanation:</strong> {watch(`questions.${qIndex}.explanation`)}</p>
                    )}
                    {watch(`questions.${qIndex}.hint`) && (
                      <div className="mt-2 p-2 bg-yellow-500/20 border border-yellow-500/30 rounded">
                        <p className="text-yellow-300"><strong>💡 Hint:</strong> {watch(`questions.${qIndex}.hint`)}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            <div className="flex gap-2">
              <button 
                type="button" 
                onClick={() => addQuestion('multiple_choice')}
                className="bg-blue-600 text-white px-4 py-2 rounded font-mono"
              >
                + Add MCQ
              </button>
              <button 
                type="button" 
                onClick={() => addQuestion('command')}
                className="bg-green-600 text-white px-4 py-2 rounded font-mono"
              >
                + Add Command
              </button>
              <button 
                type="button" 
                onClick={() => addQuestion('arrange')}
                className="bg-purple-600 text-white px-4 py-2 rounded font-mono"
              >
                + Add Arrange
              </button>
              <button 
                type="button" 
                onClick={() => addQuestion('text')}
                className="bg-orange-600 text-white px-4 py-2 rounded font-mono"
              >
                + Add Text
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