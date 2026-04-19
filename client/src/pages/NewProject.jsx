import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import PageWrapper from '../components/layout/PageWrapper';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { formatCurrency } from '../utils/formatCurrency';

const steps = ['Project Info', 'Milestones', 'Review'];

export default function NewProject() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Step 1: Project info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [freelancerEmail, setFreelancerEmail] = useState('');

  // Step 2: Milestones
  const [milestones, setMilestones] = useState([
    { title: '', description: '', amount: '' },
  ]);

  const totalAmount = milestones.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

  const addMilestone = () => {
    setMilestones([...milestones, { title: '', description: '', amount: '' }]);
  };

  const removeMilestone = (index) => {
    if (milestones.length === 1) return;
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const updateMilestone = (index, field, value) => {
    const updated = [...milestones];
    updated[index] = { ...updated[index], [field]: value };
    setMilestones(updated);
  };

  const canProceedStep1 = title && description && freelancerEmail;
  const canProceedStep2 = milestones.every((m) => m.title && m.amount && parseFloat(m.amount) > 0);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/api/projects', {
        title,
        description,
        freelancerEmail,
        milestones: milestones.map((m) => ({
          title: m.title,
          description: m.description,
          amount: parseFloat(m.amount),
        })),
      });
      navigate(`/projects/${data.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageWrapper>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Create New Project</h1>
          <p className="text-muted">Define your project scope, milestones, and assign a freelancer</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-3 mb-8">
          {steps.map((label, i) => (
            <div key={i} className="flex items-center gap-3 flex-1">
              <div className="flex items-center gap-2 flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-all duration-300 ${
                    i <= step
                      ? 'bg-indigo text-white'
                      : 'bg-white/5 text-muted'
                  }`}
                >
                  {i < step ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </div>
                <span className={`text-sm font-medium hidden sm:block ${i <= step ? 'text-white' : 'text-muted'}`}>
                  {label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`h-[2px] w-8 rounded-full transition-colors ${i < step ? 'bg-indigo' : 'bg-white/10'}`} />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="bg-danger/10 border border-danger/20 text-danger text-sm rounded-lg px-4 py-3 mb-6">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* Step 1: Project Info */}
          {step === 0 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <div className="space-y-5">
                  <div>
                    <label htmlFor="project-title" className="block text-sm font-medium text-muted mb-2">
                      Project title
                    </label>
                    <input
                      id="project-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors"
                      placeholder="E-commerce website redesign"
                    />
                  </div>
                  <div>
                    <label htmlFor="project-desc" className="block text-sm font-medium text-muted mb-2">
                      Description
                    </label>
                    <textarea
                      id="project-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors resize-none"
                      placeholder="Describe the project scope, deliverables, and timeline expectations..."
                    />
                  </div>
                  <div>
                    <label htmlFor="freelancer-email" className="block text-sm font-medium text-muted mb-2">
                      Freelancer email
                    </label>
                    <input
                      id="freelancer-email"
                      type="email"
                      value={freelancerEmail}
                      onChange={(e) => setFreelancerEmail(e.target.value)}
                      className="w-full bg-navy border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:border-indigo transition-colors"
                      placeholder="freelancer@example.com"
                    />
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <Button onClick={() => setStep(1)} disabled={!canProceedStep1}>
                    Next: Add Milestones
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Step 2: Milestones */}
          {step === 1 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <div className="space-y-4">
                  {milestones.map((m, i) => (
                    <div
                      key={i}
                      className="bg-navy/50 rounded-xl border border-white/[0.04] p-4"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-semibold text-indigo-light">
                          Milestone {i + 1}
                        </span>
                        {milestones.length > 1 && (
                          <button
                            onClick={() => removeMilestone(i)}
                            className="text-muted hover:text-danger text-xs transition-colors"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid sm:grid-cols-[1fr,auto] gap-3">
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={m.title}
                            onChange={(e) => updateMilestone(i, 'title', e.target.value)}
                            className="w-full bg-navy border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/20 focus:border-indigo transition-colors"
                            placeholder="Milestone title"
                          />
                          <input
                            type="text"
                            value={m.description}
                            onChange={(e) => updateMilestone(i, 'description', e.target.value)}
                            className="w-full bg-navy border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/20 focus:border-indigo transition-colors"
                            placeholder="Brief description (optional)"
                          />
                        </div>
                        <div className="sm:w-36">
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">₹</span>
                            <input
                              type="number"
                              value={m.amount}
                              onChange={(e) => updateMilestone(i, 'amount', e.target.value)}
                              className="w-full bg-navy border border-white/10 rounded-lg pl-7 pr-3 py-2.5 text-sm text-white placeholder-white/20 focus:border-indigo transition-colors"
                              placeholder="Amount"
                              min="1"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={addMilestone}
                  className="mt-4 w-full py-2.5 border border-dashed border-white/10 rounded-xl text-sm text-muted hover:text-white hover:border-white/20 transition-colors"
                >
                  + Add another milestone
                </button>

                {/* Live total */}
                <div className="mt-6 flex items-center justify-between py-3 px-4 bg-indigo/5 rounded-lg border border-indigo/10">
                  <span className="text-sm font-medium text-muted">Total project value</span>
                  <span className="text-xl font-bold text-white">{formatCurrency(totalAmount)}</span>
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(0)}>Back</Button>
                  <Button onClick={() => setStep(2)} disabled={!canProceedStep2}>
                    Next: Review
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Step 3: Review */}
          {step === 2 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <h3 className="text-lg font-bold text-white mb-4">Review your project</h3>

                <div className="space-y-4 mb-6">
                  <div className="bg-navy/50 rounded-lg p-4">
                    <div className="text-xs text-muted uppercase tracking-wider mb-1">Title</div>
                    <div className="text-white font-medium">{title}</div>
                  </div>
                  <div className="bg-navy/50 rounded-lg p-4">
                    <div className="text-xs text-muted uppercase tracking-wider mb-1">Description</div>
                    <div className="text-white/80 text-sm">{description}</div>
                  </div>
                  <div className="bg-navy/50 rounded-lg p-4">
                    <div className="text-xs text-muted uppercase tracking-wider mb-1">Freelancer</div>
                    <div className="text-white font-medium">{freelancerEmail}</div>
                  </div>
                </div>

                <h4 className="text-sm font-semibold text-muted uppercase tracking-wider mb-3">
                  Milestones ({milestones.length})
                </h4>
                <div className="space-y-2 mb-6">
                  {milestones.map((m, i) => (
                    <div key={i} className="flex items-center justify-between bg-navy/50 rounded-lg p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-indigo/10 text-indigo-light text-xs font-bold flex items-center justify-center">
                          {i + 1}
                        </div>
                        <span className="text-white text-sm font-medium">{m.title}</span>
                      </div>
                      <span className="text-white font-semibold text-sm">{formatCurrency(m.amount)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between py-3 px-4 bg-indigo/5 rounded-lg border border-indigo/10 mb-6">
                  <span className="text-sm font-medium text-muted">Total</span>
                  <span className="text-xl font-bold text-white">{formatCurrency(totalAmount)}</span>
                </div>

                <div className="flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
                  <Button onClick={handleSubmit} loading={loading}>
                    Create Project
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageWrapper>
  );
}
