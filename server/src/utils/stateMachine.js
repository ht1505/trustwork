// Milestone FSM. All allowed state transitions are declared here.
// No DB calls inside this file — it is a pure function utility.
// Adding a new transition requires changing only this file.

const TRANSITIONS = {
  CREATED:   ['ESCROWED'],
  ESCROWED:  ['SUBMITTED'],
  SUBMITTED: ['APPROVED', 'DISPUTED'],
  APPROVED:  ['RELEASED'],
  DISPUTED:  ['RELEASED'],  // After dispute resolution
  RELEASED:  [],            // Terminal state — cannot transition further
};

function canTransition(current, target) {
  return (TRANSITIONS[current] || []).includes(target);
}

// Throws a 409 error that the global error handler will catch.
function assertTransition(current, target) {
  if (!canTransition(current, target)) {
    const err = new Error(`Invalid transition: ${current} -> ${target}`);
    err.statusCode = 409;
    throw err;
  }
}

module.exports = { canTransition, assertTransition, TRANSITIONS };
