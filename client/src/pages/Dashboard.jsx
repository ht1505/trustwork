import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import PageWrapper from '../components/layout/PageWrapper';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { formatCurrency } from '../utils/formatCurrency';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

export default function Dashboard() {
  const { user } = useAuthStore();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try {
        const { data } = await api.get('/api/projects');
        setProjects(data.data);
      } catch (err) {
        console.error('Failed to fetch projects:', err);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  const isClient = user?.role === 'client';

  return (
    <PageWrapper>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            {isClient ? 'My Projects' : 'Active Projects'}
          </h1>
          <p className="text-muted mt-1">
            {isClient
              ? 'Manage your projects and track milestone progress'
              : 'View your assigned projects and submit deliverables'}
          </p>
        </div>
        {isClient && (
          <Link to="/projects/new">
            <Button size="md">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New Project
            </Button>
          </Link>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="btn-spinner w-8 h-8 border-[3px]" />
        </div>
      )}

      {/* Empty state */}
      {!loading && projects.length === 0 && (
        <Card className="text-center py-16">
          <div className="text-4xl mb-4">📂</div>
          <h3 className="text-lg font-semibold text-white mb-2">No projects yet</h3>
          <p className="text-muted mb-6">
            {isClient
              ? 'Create your first project to get started.'
              : 'You will see projects here when clients assign you.'}
          </p>
          {isClient && (
            <Link to="/projects/new">
              <Button>Create a project</Button>
            </Link>
          )}
        </Card>
      )}

      {/* Projects grid */}
      {!loading && projects.length > 0 && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {projects.map((project) => {
            const total = parseInt(project.total_milestones) || 0;
            const released = parseInt(project.released_milestones) || 0;
            const progress = total > 0 ? (released / total) * 100 : 0;

            return (
              <motion.div key={project.id} variants={cardVariants}>
                <Link to={`/projects/${project.id}`}>
                  <Card hover className="h-full">
                    {/* Status + Amount */}
                    <div className="flex items-start justify-between mb-4">
                      <Badge status={project.status} />
                      <span className="text-lg font-bold text-white">
                        {formatCurrency(project.total_amount)}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-white font-semibold text-lg mb-1 line-clamp-1">
                      {project.title}
                    </h3>

                    {/* Counterparty */}
                    <p className="text-muted text-sm mb-5">
                      {isClient
                        ? `Freelancer: ${project.freelancer_name}`
                        : `Client: ${project.client_name}`}
                    </p>

                    {/* Progress bar */}
                    <div>
                      <div className="flex justify-between text-xs text-muted mb-2">
                        <span>Milestone progress</span>
                        <span>
                          {released}/{total} released
                        </span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
                          className="h-full rounded-full bg-gradient-to-r from-indigo to-emerald"
                        />
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </PageWrapper>
  );
}
