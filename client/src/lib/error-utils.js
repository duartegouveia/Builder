import { derivative, evaluate } from 'mathjs';

/**
 * Calculates the measurement uncertainty for a given instrument type and resolution.
 *
 * Uses standard metrology conventions:
 * - Analog instruments: uncertainty = half the smallest division (resolution / 2)
 * - Digital instruments: uncertainty = full resolution (last digit uncertainty)
 * - Unknown types: defaults to full resolution as a conservative estimate
 *
 * @param {string} type - Instrument type: 'analog' or 'digital'
 * @param {number} resolution - The smallest measurable increment of the instrument
 * @returns {number} The calculated uncertainty value
 *
 * @note No input validation is performed — callers should ensure `resolution` is
 *       a positive number and `type` is a recognized string.
 */
export function calculateUncertainty(type, resolution) {
  if (type === 'analog') return resolution / 2;
  if (type === 'digital') return resolution;
  return resolution;
}

/**
 * Computes error propagation for a mathematical expression using the
 * standard GUM (Guide to the Expression of Uncertainty in Measurement) method:
 * partial derivatives combined via root-sum-of-squares.
 *
 * For an expression f(x1, x2, ..., xn), the combined uncertainty is:
 *   u(f) = sqrt( Σ (∂f/∂xi · u(xi))² )
 *
 * Uses mathjs symbolic differentiation to compute partial derivatives analytically,
 * then evaluates them numerically at the given variable values.
 *
 * @param {string} expression - A mathematical expression string parseable by mathjs
 *        (e.g., "x^2 + 2*y", "sin(a) * b")
 * @param {Array<{name: string, value: number, uncertainty: number}>} variables -
 *        Array of variable definitions, each with:
 *        - `name`: variable name matching a symbol in the expression
 *        - `value`: the measured value of the variable
 *        - `uncertainty`: the measurement uncertainty (standard uncertainty)
 * @returns {{value: number, error: number, steps: Array<{variable: string, symbolicDerivative: string, derivativeValue: number, contribution: number}>}}
 *        Object containing:
 *        - `value`: the evaluated result of the expression
 *        - `error`: the combined standard uncertainty (root-sum-of-squares)
 *        - `steps`: per-variable breakdown showing symbolic derivative, evaluated
 *          derivative value, and squared contribution to total uncertainty
 * @throws {Error} Re-throws any mathjs parsing, differentiation, or evaluation errors
 *         (e.g., invalid expression syntax, undefined variables, non-differentiable functions)
 *
 * @note The function logs errors to console before re-throwing. Variables not present
 *       in the expression will still be processed (their derivative will be zero,
 *       contributing nothing to the total error).
 */
export function computePropagation(expression, variables) {
  try {
    const scope = variables.reduce((acc, v) => ({ ...acc, [v.name]: v.value }), {});

    const resultValue = evaluate(expression, scope);

    let sumSquaredError = 0;
    const steps = [];

    for (const v of variables) {
      const deriv = derivative(expression, v.name);
      const symbolicDeriv = deriv.toString();
      const derivValue = deriv.evaluate(scope);
      const contribution = Math.pow(derivValue * v.uncertainty, 2);
      
      sumSquaredError += contribution;

      steps.push({
        variable: v.name,
        symbolicDerivative: symbolicDeriv,
        derivativeValue: derivValue,
        contribution: contribution
      });
    }

    const totalError = Math.sqrt(sumSquaredError);

    return {
      value: resultValue,
      error: totalError,
      steps
    };

  } catch (err) {
    console.error("Calculation error:", err);
    throw err;
  }
}
