import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/axios';
import PageWrapper from '../components/layout/PageWrapper';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

function relativeTime(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now - date;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function humanizeAction(action) {
  const map = {
    PROJECT_CREATED: 'Project created',
    PROJECT_ACTIVATED: 'Project activated — funds escrowed',
    PROJECT_COMPLETED: 'Project completed — all milestones released',
    MILESTONE_SUBMITTED: 'Milestone submitted for review',
    MILESTONE_APPROVED: 'Milestone approved — payment released',
    MILESTONE_DISPUTED: 'Dispute raised on milestone',
    MILESTONE_AUTO_RELEASED: 'Milestone auto-released (7-day inactivity)',
    DISPUTE_AUTO_RESOLVED: 'Dispute auto-resolved — payment released to freelancer',
    DISPUTE_NOTE_ADDED: 'Freelancer added response to dispute',
  };
  return map[action] || action.replace(/_/g, ' ').toLowerCase();
}

const actionColors = {
  PROJECT_CREATED: 'bg-indigo/10 text-indigo-light',
  PROJECT_ACTIVATED: 'bg-indigo/10 text-indigo-light',
  PROJECT_COMPLETED: 'bg-emerald/10 text-emerald',
  MILESTONE_SUBMITTED: 'bg-amber/10 text-amber',
  MILESTONE_APPROVED: 'bg-emerald/10 text-emerald',
  MILESTONE_DISPUTED: 'bg-danger/10 text-danger',
  MILESTONE_AUTO_RELEASED: 'bg-emerald/10 text-emerald',
  DISPUTE_AUTO_RESOLVED: 'bg-emerald/10 text-emerald',
  DISPUTE_NOTE_ADDED: 'bg-amber/10 text-amber',
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export default function Ledger() {
  const { id } = useParams();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedMeta, setExpandedMeta] = useState({});

  useEffect(() => {
    async function fetch() {
      try {
        const { data } = await api.get(`/api/projects/${id}/ledger`);
        setEntries(data.data);
      } catch (err) {
        console.error('Failed to fetch ledger:', err);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [id]);

  const toggleMeta = (entryId) => {
    setExpandedMeta((prev) => ({ ...prev, [entryId]: !prev[entryId] }));
  };

  if (loading) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center py-20">
          <div className="btn-spinner w-8 h-8 border-[3px]" />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Audit Trail</h1>
          <p className="text-muted mt-1">
            Immutable log of every state change in this project
          </p>
        </div>
        <Link to={`/projects/${id}`}>
          <Button variant="secondary" size="sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to Project
          </Button>
        </Link>
      </div>

      {entries.length === 0 ? (
        <Card className="text-center py-16">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-white mb-2">No ledger entries yet</h3>
          <p className="text-muted">Actions will appear here as the project progresses</p>
        </Card>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative pl-8"
        >
          {/* Vertical line */}
          <div className="absolute left-3 top-2 bottom-2 w-[2px] bg-gradient-to-b from-indigo/40 via-indigo/20 to-transparent" />

          {entries.map((entry, i) => {
            const colors = actionColors[entry.action] || 'bg-white/5 text-muted';
            let meta = entry.meta;
            if (typeof meta === 'string') {
              try { meta = JSON.parse(meta); } catch { meta = null; }
            }

            return (
              <motion.div
                key={entry.id}
                variants={itemVariants}
                className="relative mb-4 last:mb-0"
              >
                {/* Dot */}
                <div className="absolute -left-8 top-4 w-6 h-6 rounded-full bg-navy border-2 border-indigo/30 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-indigo" />
                </div>

                <Card padding="p-4" className="ml-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors}`}>
                          {humanizeAction(entry.action)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted">
                        {entry.actor_name && (
                          <span className="font-medium text-white/70">{entry.actor_name}</span>
                        )}
                        {!entry.actor_name && entry.action.includes('AUTO') && (
                          <span className="font-medium text-white/70">System</span>
                        )}
                        <span>{relativeTime(entry.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Expandable meta */}
                  {meta && Object.keys(meta).length > 0 && (
                    <div className="mt-2">
                      <button
                        onClick={() => toggleMeta(entry.id)}
                        className="text-xs text-indigo-light hover:text-indigo transition-colors"
                      >
                        {expandedMeta[entry.id] ? 'Hide details' : 'Show details'}
                      </button>
                      {expandedMeta[entry.id] && (
                        <motion.pre
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-2 p-3 bg-navy/50 rounded-lg text-xs text-muted overflow-x-auto"
                        >
                          {JSON.stringify(meta, null, 2)}
                        </motion.pre>
                      )}
                    </div>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </PageWrapper>
  );
}
