import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export default function useProject(projectId) {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProject = useCallback(async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      setError(null);
      const { data } = await api.get(`/api/projects/${projectId}`);
      setProject(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch project');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  const submitMilestone = useCallback(async (milestoneId, payload) => {
    const { data } = await api.post(`/api/milestones/${milestoneId}/submit`, payload);
    await fetchProject();
    return data.data;
  }, [fetchProject]);

  const approveMilestone = useCallback(async (milestoneId) => {
    const { data } = await api.post(`/api/milestones/${milestoneId}/approve`);
    await fetchProject();
    return data.data;
  }, [fetchProject]);

  const disputeMilestone = useCallback(async (milestoneId, reason) => {
    const { data } = await api.post(`/api/milestones/${milestoneId}/dispute`, { reason });
    await fetchProject();
    return data.data;
  }, [fetchProject]);

  const activateProject = useCallback(async () => {
    const { data } = await api.patch(`/api/projects/${projectId}/activate`);
    await fetchProject();
    return data.data;
  }, [projectId, fetchProject]);

  return {
    project,
    loading,
    error,
    refetch: fetchProject,
    submitMilestone,
    approveMilestone,
    disputeMilestone,
    activateProject,
  };
}
