import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon as X,
  BoltIcon as Zap,
  TrophyIcon as Award,
  CalendarIcon as Calendar,
  ArrowTrendingUpIcon as TrendingUp,
  ChartBarIcon as BarChart3
} from '@heroicons/react/24/outline';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface XpAllocationData {
  totalXpEarned: number;
  totalAllocatedXp: number;
  courseCompletions: Array<{
    courseId: string;
    courseTitle: string;
    xpAllocated: number;
    completedAt: string;
  }>;
  moduleCompletions: Array<{
    moduleId: string;
    moduleTitle: string;
    xpEarned: number;
    completedAt: string;
  }>;
}

interface XpAllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const XpAllocationModal: React.FC<XpAllocationModalProps> = ({ isOpen, onClose }) => {
  const { user, fetchWithAuth } = useAuth();
  const [xpData, setXpData] = useState<XpAllocationData | null>(null);
  const [loading, setLoading] = useState(false);

  const defaultXpData = {
    totalXpEarned: 0,
    totalAllocatedXp: 0,
    courseCompletions: [],
    moduleCompletions: []
  };

  useEffect(() => {
    if (isOpen && user?._id) {
      fetchXpAllocation();
    }
  }, [isOpen, user?._id]);

  const fetchXpAllocation = async () => {
    if (!user?._id) return;
    
    setLoading(true);
    try {
      const response = await fetchWithAuth(`/api/progress/user/${user._id}/xp-allocation`);
      const data = await response.json();
      if (
        typeof data !== 'object' ||
        data === null ||
        !('totalXpEarned' in data) ||
        !('totalAllocatedXp' in data) ||
        !Array.isArray(data.courseCompletions) ||
        !Array.isArray(data.moduleCompletions)
      ) {
        setXpData(defaultXpData);
      } else {
        setXpData(data);
      }
    } catch (error) {
      console.error('Error fetching XP allocation:', error);
      setXpData(defaultXpData);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-[#10151c] border border-[#232b39] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[#232b39]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-lg">
                <Zap className="h-6 w-6 text-black" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white font-mono">XP Allocation Details</h2>
                <p className="text-gray-400 text-sm">Your experience points breakdown</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[#232b39] rounded-lg transition-colors"
            >
              <X className="h-6 w-6 text-gray-400" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            {loading ? (
              <div className="text-center py-8">
                <div className="text-cyan-400 font-mono text-lg">🔄 Loading XP data...</div>
              </div>
            ) : xpData ? (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-[#1a2230] border-[#232b39]">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-yellow-400/20 rounded-lg">
                          <Zap className="h-5 w-5 text-yellow-400" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-yellow-400 font-mono">
                            {xpData.totalXpEarned}
                          </div>
                          <div className="text-xs text-gray-400 font-mono">Module XP</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#1a2230] border-[#232b39]">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-orange-400/20 rounded-lg">
                          <Award className="h-5 w-5 text-orange-400" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-orange-400 font-mono">
                            {xpData.totalAllocatedXp}
                          </div>
                          <div className="text-xs text-gray-400 font-mono">XP Obtained</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#1a2230] border-[#232b39]">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-400/20 rounded-lg">
                          <TrendingUp className="h-5 w-5 text-green-400" />
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-green-400 font-mono">
                            {xpData.totalXpEarned + xpData.totalAllocatedXp}
                          </div>
                          <div className="text-xs text-gray-400 font-mono">Total XP</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* XP History */}
                {(Array.isArray(xpData.courseCompletions) && xpData.courseCompletions.length > 0) || (Array.isArray(xpData.moduleCompletions) && xpData.moduleCompletions.length > 0) ? (
                  <Card className="bg-[#1a2230] border-[#232b39] mt-6">
                    <CardHeader>
                      <CardTitle className="text-purple-400 font-mono flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        XP History
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-left font-mono text-sm">
                          <thead>
                            <tr>
                              <th className="px-4 py-2 text-gray-400">Type</th>
                              <th className="px-4 py-2 text-gray-400">Name</th>
                              <th className="px-4 py-2 text-gray-400">XP</th>
                              <th className="px-4 py-2 text-gray-400">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {xpData.courseCompletions.map((c, i) => (
                              <tr key={`course-${i}`}> 
                                <td className="px-4 py-2 text-orange-400">Course</td>
                                <td className="px-4 py-2 text-white">{c.courseTitle}</td>
                                <td className="px-4 py-2 text-orange-400">{c.xpAllocated}</td>
                                <td className="px-4 py-2 text-gray-400">{formatDate(c.completedAt)}</td>
                              </tr>
                            ))}
                            {xpData.moduleCompletions.map((m, i) => (
                              <tr key={`module-${i}`}> 
                                <td className="px-4 py-2 text-yellow-400">Module</td>
                                <td className="px-4 py-2 text-white">{m.moduleTitle}</td>
                                <td className="px-4 py-2 text-yellow-400">{m.xpEarned}</td>
                                <td className="px-4 py-2 text-gray-400">{formatDate(m.completedAt)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                ) : null}

                {/* Course Completions */}
                {Array.isArray(xpData.courseCompletions) && xpData.courseCompletions.length > 0 && (
                  <Card className="bg-[#1a2230] border-[#232b39]">
                    <CardHeader>
                      <CardTitle className="text-orange-400 font-mono flex items-center gap-2">
                        <Award className="h-5 w-5" />
                        Course Completion XP
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {xpData.courseCompletions.map((completion, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-[#162a2a] rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-orange-400/20 rounded-full flex items-center justify-center">
                                <span className="text-orange-400 font-bold text-sm">{index + 1}</span>
                              </div>
                              <div>
                                <div className="font-mono text-white">{completion.courseTitle}</div>
                                <div className="text-xs text-gray-400 flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {formatDate(completion.completedAt)}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-orange-400 font-mono">
                                +{completion.xpAllocated} XP
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Module Completions */}
                {Array.isArray(xpData.moduleCompletions) && xpData.moduleCompletions.length > 0 && (
                  <Card className="bg-[#1a2230] border-[#232b39]">
                    <CardHeader>
                      <CardTitle className="text-yellow-400 font-mono flex items-center gap-2">
                        <Zap className="h-5 w-5" />
                        Module Completion XP
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {xpData.moduleCompletions.slice(0, 10).map((completion, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-[#162a2a] rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-yellow-400/20 rounded-full flex items-center justify-center">
                                <span className="text-yellow-400 font-bold text-sm">{index + 1}</span>
                              </div>
                              <div>
                                <div className="font-mono text-white">{completion.moduleTitle}</div>
                                <div className="text-xs text-gray-400 flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {formatDate(completion.completedAt)}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-yellow-400 font-mono">
                                +{completion.xpEarned} XP
                              </div>
                            </div>
                          </div>
                        ))}
                        {xpData.moduleCompletions.length > 10 && (
                          <div className="text-center text-gray-400 font-mono text-sm py-2">
                            ... and {xpData.moduleCompletions.length - 10} more modules
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {Array.isArray(xpData.courseCompletions) && Array.isArray(xpData.moduleCompletions) && xpData.courseCompletions.length === 0 && xpData.moduleCompletions.length === 0 && (
                  <div className="text-center py-8">
                    <div className="text-gray-400 font-mono">No XP data available yet. Complete some courses to see your XP allocation!</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-red-400 font-mono">Failed to load XP data</div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default XpAllocationModal;