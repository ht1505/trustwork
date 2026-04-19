import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.15 } },
};

const steps = [
  {
    num: '01',
    title: 'Client deposits first',
    desc: '100% of the project cost is locked before any work begins.',
    color: '#6366F1',
  },
  {
    num: '02',
    title: 'You build, milestone by milestone',
    desc: 'Submit each milestone with proof. Get paid on approval — or automatically in 7 days.',
    color: '#F59E0B',
  },
  {
    num: '03',
    title: 'Disputes are settled fairly',
    desc: 'If a client raises a dispute, it is recorded and auto-resolved in 3 days.',
    color: '#10B981',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden pt-20 pb-28">
        {/* Background gradient orbs */}
        <div className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-indigo/[0.07] blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-100px] right-[-200px] w-[400px] h-[400px] rounded-full bg-emerald/[0.05] blur-[100px] pointer-events-none" />

        <div className="max-w-[1100px] mx-auto px-6 relative z-10">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={stagger}
            className="text-center max-w-3xl mx-auto"
          >
            <motion.div variants={fadeUp} className="mb-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo/10 border border-indigo/20 text-indigo-light text-sm font-medium">
                <span className="w-2 h-2 rounded-full bg-indigo animate-pulse" />
                Built for Indian freelancers
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6"
            >
              Your work is done.{' '}
              <span className="gradient-text">Your payment is guaranteed.</span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="text-lg sm:text-xl text-muted leading-relaxed mb-10 max-w-2xl mx-auto"
            >
              TrustWork holds client payments in escrow before you write a single line of code.
              Get paid per milestone — automatically.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/register"
                className="w-full sm:w-auto px-8 py-3.5 bg-indigo hover:bg-indigo-dark text-white font-semibold rounded-xl transition-colors text-center"
              >
                Start working safely
              </Link>
              <a
                href="#how-it-works"
                className="w-full sm:w-auto px-8 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl border border-white/10 transition-colors text-center"
              >
                See how it works
              </a>
            </motion.div>
          </motion.div>

          {/* Milestone animation */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mt-20"
          >
            <div className="milestone-demo">
              <div className="milestone-card-demo glow-indigo">
                <div className="text-xs text-muted mb-2 font-medium uppercase tracking-wider">Milestone 1</div>
                <div className="text-sm font-bold text-white mb-1">API Development</div>
                <div className="card-status text-xs font-semibold mt-2">IN ESCROW</div>
              </div>
              <div className="milestone-connector" />
              <div className="milestone-card-demo">
                <div className="text-xs text-muted mb-2 font-medium uppercase tracking-wider">Milestone 2</div>
                <div className="text-sm font-bold text-white mb-1">Frontend Build</div>
                <div className="card-status text-xs font-semibold mt-2">UNDER REVIEW</div>
              </div>
              <div className="milestone-connector" />
              <div className="milestone-card-demo glow-emerald">
                <div className="text-xs text-muted mb-2 font-medium uppercase tracking-wider">Milestone 3</div>
                <div className="text-sm font-bold text-white mb-1">Deployment</div>
                <div className="card-status text-xs font-semibold mt-2">RELEASED</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how-it-works" className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-navy via-card/30 to-navy pointer-events-none" />
        <div className="max-w-[1100px] mx-auto px-6 relative z-10">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.h2
              variants={fadeUp}
              className="text-3xl sm:text-4xl font-bold text-white mb-4"
            >
              Built for Indian freelancers who are tired of chasing payments.
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-muted text-lg max-w-xl mx-auto"
            >
              Three steps. Zero trust required between parties.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            variants={stagger}
            className="grid md:grid-cols-3 gap-8"
          >
            {steps.map((step, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="relative bg-card rounded-2xl border border-white/[0.06] p-8 group hover:border-white/10 transition-all duration-300"
              >
                {/* Step number */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold mb-6"
                  style={{ backgroundColor: step.color + '15', color: step.color }}
                >
                  {step.num}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
                <p className="text-muted leading-relaxed">{step.desc}</p>

                {/* Decorative line */}
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-14 -right-4 w-8 h-[2px]" style={{ backgroundColor: step.color + '30' }} />
                )}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== TRUST INDICATORS ===== */}
      <section className="py-24">
        <div className="max-w-[1100px] mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid sm:grid-cols-3 gap-8 text-center"
          >
            {[
              { value: '7 days', label: 'Auto-release if client does not respond', icon: '⏱' },
              { value: '3 days', label: 'Disputes auto-resolved in freelancer favor', icon: '⚖' },
              { value: '100%', label: 'Payment locked before work starts', icon: '🔒' },
            ].map((stat, i) => (
              <motion.div key={i} variants={fadeUp} className="p-6">
                <div className="text-3xl mb-3">{stat.icon}</div>
                <div className="text-3xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-muted text-sm">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="py-24">
        <div className="max-w-[1100px] mx-auto px-6">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="relative bg-gradient-to-br from-indigo/20 to-indigo/5 rounded-3xl border border-indigo/20 p-12 sm:p-16 text-center overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo/10 rounded-full blur-[100px] pointer-events-none" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 relative z-10">
              Stop chasing payments. Start building.
            </h2>
            <p className="text-muted text-lg mb-8 max-w-lg mx-auto relative z-10">
              Join TrustWork and let the platform handle the money while you focus on delivering great work.
            </p>
            <Link
              to="/register"
              className="relative z-10 inline-flex px-8 py-3.5 bg-indigo hover:bg-indigo-dark text-white font-semibold rounded-xl transition-colors"
            >
              Create your account
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/[0.06] py-8">
        <div className="max-w-[1100px] mx-auto px-6 text-center">
          <p className="text-muted text-sm">TrustWork — Securing India's freelance economy.</p>
        </div>
      </footer>
    </div>
  );
}
