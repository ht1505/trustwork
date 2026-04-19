import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import useProject from '../hooks/useProject';
import useAuthStore from '../store/authStore';
import PageWrapper from '../components/layout/PageWrapper';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { formatCurrency } from '../utils/formatCurrency';

function timeRemaining(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const now = new Date();
  const diff = target - now;
  if (diff <= 0) return 'Any moment now';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h remaining`;
  return `${hours}h remaining`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const milestoneVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const { project, loading, error, submitMilestone, approveMilestone, disputeMilestone, activateProject } = useProject(id);

  // Modal states
  const [submitModal, setSubmitModal] = useState({ open: false, milestoneId: null });
  const [disputeModal, setDisputeModal] = useState({ open: false, milestoneId: null });
  const [deliverableUrl, setDeliverableUrl] = useState('');
  const [submissionNote, setSubmissionNote] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  const isClient = user?.role === 'client';
  const isFreelancer = user?.role === 'freelancer';

  const handleSubmitMilestone = async () => {
    setActionLoading('submit');
    try {
      await submitMilestone(submitModal.milestoneId, {
        deliverableUrl,
        note: submissionNote,
      });
      setSubmitModal({ open: false, milestoneId: null });
      setDeliverableUrl('');
      setSubmissionNote('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit milestone');
    } finally {
      setActionLoading('');
    }
  };

  const handleApprove = async (milestoneId) => {
    setActionLoading(`approve-${milestoneId}`);
    try {
      await approveMilestone(milestoneId);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve');
    } finally {
      setActionLoading('');
    }
  };

  const handleDispute = async () => {
    setActionLoading('dispute');
    try {
      await disputeMilestone(disputeModal.milestoneId, disputeReason);
      setDisputeModal({ open: false, milestoneId: null });
      setDisputeReason('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to raise dispute');
    } finally {
      setActionLoading('');
    }
  };

  const handleActivate = async () => {
    setActionLoading('activate');
    try {
      await activateProject();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to activate');
    } finally {
      setActionLoading('');
    }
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

  if (error || !project) {
    return (
      <PageWrapper>
        <Card className="text-center py-16">
          <div className="text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-white mb-2">
            {error || 'Project not found'}
          </h3>
          <Link to="/dashboard">
            <Button variant="secondary" className="mt-4">Back to Dashboard</Button>
          </Link>
        </Card>
      </PageWrapper>
    );
  }

  const milestones = project.milestones || [];
  const releasedCount = milestones.filter((m) => m.status === 'RELEASED').length;

  return (
    <PageWrapper>
      {/* ===== PROJECT HEADER ===== */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{project.title}</h1>
              <Badge status={project.status} />
            </div>
            <p className="text-muted text-sm max-w-xl">{project.description}</p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-2xl font-bold text-white">{formatCurrency(project.total_amount)}</div>
            <div className="text-xs text-muted mt-1">
              {releasedCount}/{milestones.length} milestones released
            </div>
          </div>
        </div>

        {/* Client vs Freelancer */}
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo/10 flex items-center justify-center text-indigo-light text-xs font-bold">
              {project.client?.name?.charAt(0) || 'C'}
            </div>
            <div>
              <div className="text-muted text-xs">Client</div>
              <div className="text-white font-medium">{project.client?.name}</div>
            </div>
          </div>
          <div className="text-muted">→</div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald/10 flex items-center justify-center text-emerald text-xs font-bold">
              {project.freelancer?.name?.charAt(0) || 'F'}
            </div>
            <div>
              <div className="text-muted text-xs">Freelancer</div>
              <div className="text-white font-medium">{project.freelancer?.name}</div>
            </div>
          </div>
        </div>

        {/* Activate button for DRAFT projects */}
        {isClient && project.status === 'DRAFT' && (
          <div className="mt-6 p-4 bg-indigo/5 rounded-xl border border-indigo/10">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-semibold text-sm">Project is in Draft</div>
                <div className="text-muted text-xs mt-0.5">
                  Activate to lock funds in escrow and allow the freelancer to begin work
                </div>
              </div>
              <Button
                onClick={handleActivate}
                loading={actionLoading === 'activate'}
                size="sm"
              >
                Activate & Escrow {formatCurrency(project.total_amount)}
              </Button>
            </div>
          </div>
        )}
      </motion.div>

      {/* ===== MILESTONE TIMELINE ===== */}
      <div className="mb-12">
        <h2 className="text-lg font-bold text-white mb-6">Milestone Timeline</h2>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative pl-12"
        >
          {/* Vertical line */}
          <div className="timeline-line" />

          {milestones.map((milestone, i) => {
            const isLast = i === milestones.length - 1;
            const statusColor =
              milestone.status === 'RELEASED' ? 'bg-emerald' :
              milestone.status === 'DISPUTED' ? 'bg-danger' :
              milestone.status === 'SUBMITTED' ? 'bg-amber' :
              milestone.status === 'ESCROWED' ? 'bg-indigo' :
              'bg-white/20';

            return (
              <motion.div
                key={milestone.id}
                variants={milestoneVariants}
                className={`relative ${isLast ? '' : 'mb-6'}`}
              >
                {/* Timeline dot */}
                <div
                  className={`absolute -left-12 top-6 w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold z-10 border-4 border-navy ${statusColor} ${
                    milestone.status === 'RELEASED' ? 'text-white' : 'text-white'
                  }`}
                >
                  {milestone.status === 'RELEASED' ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  ) : (
                    milestone.sequence_order
                  )}
                </div>

                {/* Card */}
                <Card className="ml-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-white font-semibold text-lg">{milestone.title}</h3>
                      {milestone.description && (
                        <p className="text-muted text-sm mt-1">{milestone.description}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <div className="text-white font-bold">{formatCurrency(milestone.amount)}</div>
                      <Badge status={milestone.status} className="mt-1" />
                    </div>
                  </div>

                  {/* Timestamps */}
                  <div className="flex flex-wrap gap-4 text-xs text-muted mt-3">
                    {milestone.submitted_at && (
                      <span>Submitted: {formatDate(milestone.submitted_at)}</span>
                    )}
                    {milestone.approved_at && (
                      <span>Approved: {formatDate(milestone.approved_at)}</span>
                    )}
                  </div>

                  {/* Deliverable URL */}
                  {milestone.deliverable_url && (
                    <div className="mt-3 p-2.5 bg-navy/50 rounded-lg">
                      <div className="text-xs text-muted mb-1">Deliverable</div>
                      <a
                        href={milestone.deliverable_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-light text-sm hover:underline break-all"
                      >
                        {milestone.deliverable_url}
                      </a>
                      {milestone.submission_note && (
                        <p className="text-muted text-xs mt-1">{milestone.submission_note}</p>
                      )}
                    </div>
                  )}

                  {/* Auto-release / auto-resolve countdown */}
                  {milestone.status === 'SUBMITTED' && milestone.auto_release_at && (
                    <div className="mt-3 flex items-center gap-2 text-amber text-xs font-medium">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 6v6l4 2" />
                      </svg>
                      Auto-releases in {timeRemaining(milestone.auto_release_at)}
                    </div>
                  )}

                  {milestone.status === 'DISPUTED' && milestone.dispute?.auto_resolve_at && (
                    <div className="mt-3 flex items-center gap-2 text-danger text-xs font-medium">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 6v6l4 2" />
                      </svg>
                      Auto-resolves in {timeRemaining(milestone.dispute.auto_resolve_at)}
                    </div>
                  )}

                  {/* Dispute info */}
                  {milestone.status === 'DISPUTED' && milestone.dispute && (
                    <div className="mt-3 p-3 bg-danger/5 rounded-lg border border-danger/10">
                      <div className="text-xs text-danger font-semibold mb-1">Dispute Reason</div>
                      <p className="text-muted text-sm">{milestone.dispute.reason}</p>
                      {milestone.dispute.freelancer_note && (
                        <div className="mt-2">
                          <div className="text-xs text-amber font-semibold mb-1">Freelancer Response</div>
                          <p className="text-muted text-sm">{milestone.dispute.freelancer_note}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {/* Freelancer: Submit milestone */}
                    {isFreelancer && milestone.status === 'ESCROWED' && (
                      <Button
                        size="sm"
                        onClick={() => setSubmitModal({ open: true, milestoneId: milestone.id })}
                      >
                        Submit Milestone
                      </Button>
                    )}

                    {/* Client: Approve or Dispute */}
                    {isClient && milestone.status === 'SUBMITTED' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleApprove(milestone.id)}
                          loading={actionLoading === `approve-${milestone.id}`}
                        >
                          Approve & Release
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setDisputeModal({ open: true, milestoneId: milestone.id })}
                        >
                          Dispute
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* ===== AUDIT TRAIL LINK ===== */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold">Audit Trail</h3>
            <p className="text-muted text-sm mt-0.5">
              View the complete ledger of all state changes for this project
            </p>
          </div>
          <Link to={`/projects/${id}/ledger`}>
            <Button variant="secondary" size="sm">
              View Ledger
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Button>
          </Link>
        </div>
      </Card>

      {/* ===== SUBMIT MODAL ===== */}
      <Modal
        isOpen={submitModal.open}
        onClose={() => setSubmitModal({ open: false, milestoneId: null })}
        title="Submit Milestone"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="deliverable-url" className="block text-sm font-medium text-muted mb-2">
              Deliverable URL
            </label>
            <input
              id="deliverable-url"
              type="url"
              value={deliverableUrl}
              onChange={(e) => setDeliverableUrl(e.target.value)}
              className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors"
              placeholder="https://github.com/your-repo/pull/1"
            />
            <p className="text-xs text-muted mt-1.5">
              Share a link to your GitHub PR, deployed URL, Google Drive file, or similar
            </p>
          </div>
          <div>
            <label htmlFor="submission-note" className="block text-sm font-medium text-muted mb-2">
              Note (optional)
            </label>
            <textarea
              id="submission-note"
              value={submissionNote}
              onChange={(e) => setSubmissionNote(e.target.value)}
              rows={3}
              className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors resize-none"
              placeholder="Describe what you've completed in this milestone..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              onClick={() => setSubmitModal({ open: false, milestoneId: null })}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitMilestone}
              loading={actionLoading === 'submit'}
              disabled={!deliverableUrl}
            >
              Submit for Review
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===== DISPUTE MODAL ===== */}
      <Modal
        isOpen={disputeModal.open}
        onClose={() => setDisputeModal({ open: false, milestoneId: null })}
        title="Raise a Dispute"
      >
        <div className="space-y-4">
          <div className="p-3 bg-danger/5 rounded-lg border border-danger/10">
            <p className="text-sm text-muted">
              Disputes are auto-resolved in <span className="text-danger font-semibold">3 days</span> if
              no further action is taken. The payment will be released to the freelancer.
            </p>
          </div>
          <div>
            <label htmlFor="dispute-reason" className="block text-sm font-medium text-muted mb-2">
              Reason for dispute
            </label>
            <textarea
              id="dispute-reason"
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              rows={4}
              className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors resize-none"
              placeholder="Explain why you are disputing this milestone..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              onClick={() => setDisputeModal({ open: false, milestoneId: null })}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDispute}
              loading={actionLoading === 'dispute'}
              disabled={!disputeReason}
            >
              Raise Dispute
            </Button>
          </div>
        </div>
      </Modal>
    </PageWrapper>
  );
}
