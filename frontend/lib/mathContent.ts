/**
 * Mathematics shown in the animated hero, directive V3.1 section 3.
 *
 * Every expression here is standard, public textbook mathematics, written in the
 * conventional form and checked for correctness. Nothing in this file is derived from
 * a proprietary JPMGX algorithm, and no client calculation appears anywhere in it.
 *
 * `depth` places an expression in the parallax stack: 0 is furthest back and faintest,
 * 2 is nearest the viewer and most legible.
 */

export type Expression = {
  tex: string;
  /** Field of mathematics, used to vary which expressions appear together. */
  field: string;
  depth: 0 | 1 | 2;
};

export const EXPRESSIONS: Expression[] = [
  // --- Calculus ---------------------------------------------------------------
  { tex: String.raw`\int_a^b f'(x)\,dx = f(b) - f(a)`, field: "calculus", depth: 2 },
  {
    tex: String.raw`\frac{d}{dx}\left[\int_a^x f(t)\,dt\right] = f(x)`,
    field: "calculus",
    depth: 1,
  },
  { tex: String.raw`e^{x} = \sum_{n=0}^{\infty} \frac{x^{n}}{n!}`, field: "calculus", depth: 2 },
  {
    tex: String.raw`\nabla f = \frac{\partial f}{\partial x}\mathbf{i} + \frac{\partial f}{\partial y}\mathbf{j}`,
    field: "calculus",
    depth: 0,
  },

  // --- Linear algebra ----------------------------------------------------------
  { tex: String.raw`A\mathbf{v} = \lambda\mathbf{v}`, field: "linear algebra", depth: 2 },
  { tex: String.raw`\det(A - \lambda I) = 0`, field: "linear algebra", depth: 2 },
  {
    tex: String.raw`\begin{bmatrix} a_{11} & a_{12} \\ a_{21} & a_{22} \end{bmatrix}
      \begin{bmatrix} x_1 \\ x_2 \end{bmatrix} =
      \begin{bmatrix} b_1 \\ b_2 \end{bmatrix}`,
    field: "linear algebra",
    depth: 1,
  },
  { tex: String.raw`(AB)^{\mathsf{T}} = B^{\mathsf{T}}A^{\mathsf{T}}`, field: "linear algebra", depth: 0 },

  // --- Differential equations ----------------------------------------------------
  { tex: String.raw`m\ddot{x} + c\dot{x} + kx = F(t)`, field: "differential equations", depth: 2 },
  {
    tex: String.raw`\frac{\partial u}{\partial t} = \alpha\frac{\partial^{2} u}{\partial x^{2}}`,
    field: "differential equations",
    depth: 1,
  },
  {
    tex: String.raw`\nabla^{2} u = \frac{1}{c^{2}}\frac{\partial^{2} u}{\partial t^{2}}`,
    field: "differential equations",
    depth: 1,
  },

  // --- Laplace and Heaviside operational calculus ---------------------------------
  {
    tex: String.raw`\mathcal{L}\{f(t)\} = \int_{0}^{\infty} e^{-st}f(t)\,dt`,
    field: "Laplace analysis",
    depth: 2,
  },
  { tex: String.raw`\mathcal{L}\{f'(t)\} = sF(s) - f(0)`, field: "Laplace analysis", depth: 2 },
  {
    tex: String.raw`\mathcal{L}\{H(t-a)\} = \frac{e^{-as}}{s},\quad a \geq 0`,
    field: "Heaviside calculus",
    depth: 1,
  },
  {
    // Heaviside expansion theorem, for distinct simple poles of Q.
    tex: String.raw`\mathcal{L}^{-1}\!\left\{\frac{P(s)}{Q(s)}\right\} = \sum_{k} \frac{P(s_k)}{Q'(s_k)}e^{s_k t}`,
    field: "Heaviside calculus",
    depth: 1,
  },

  // --- Fourier analysis ------------------------------------------------------------
  {
    tex: String.raw`\hat{f}(\omega) = \int_{-\infty}^{\infty} f(t)e^{-i\omega t}\,dt`,
    field: "Fourier analysis",
    depth: 2,
  },
  {
    tex: String.raw`f(t) = \frac{a_0}{2} + \sum_{n=1}^{\infty}\bigl(a_n\cos n\omega t + b_n\sin n\omega t\bigr)`,
    field: "Fourier analysis",
    depth: 1,
  },

  // --- Electrical engineering --------------------------------------------------------
  {
    tex: String.raw`Z = R + j\left(\omega L - \frac{1}{\omega C}\right)`,
    field: "electrical",
    depth: 2,
  },
  { tex: String.raw`E = \tfrac{1}{2}CV^{2}`, field: "electrical", depth: 2 },
  { tex: String.raw`P = VI\cos\varphi`, field: "electrical", depth: 1 },
  {
    tex: String.raw`\frac{\partial^{2} V}{\partial x^{2}} = LC\frac{\partial^{2} V}{\partial t^{2}}`,
    field: "transmission lines",
    depth: 0,
  },

  // --- Electromagnetics ----------------------------------------------------------------
  { tex: String.raw`\nabla\cdot\mathbf{E} = \frac{\rho}{\varepsilon_0}`, field: "electromagnetics", depth: 2 },
  {
    tex: String.raw`\nabla\times\mathbf{E} = -\frac{\partial\mathbf{B}}{\partial t}`,
    field: "electromagnetics",
    depth: 1,
  },
  {
    tex: String.raw`\nabla\times\mathbf{B} = \mu_0\mathbf{J} + \mu_0\varepsilon_0\frac{\partial\mathbf{E}}{\partial t}`,
    field: "electromagnetics",
    depth: 0,
  },

  // --- Mechanical ------------------------------------------------------------------------
  { tex: String.raw`\tau = I\alpha`, field: "mechanical", depth: 2 },
  { tex: String.raw`T = \tfrac{1}{2}I\omega^{2}`, field: "mechanical", depth: 1 },

  // --- Thermodynamics ----------------------------------------------------------------------
  { tex: String.raw`\dot{Q} = \dot{m}c_p\,\Delta T`, field: "thermodynamics", depth: 2 },
  { tex: String.raw`\eta_{\text{Carnot}} = 1 - \frac{T_c}{T_h}`, field: "thermodynamics", depth: 1 },
  { tex: String.raw`\mathrm{COP} = \frac{Q_c}{W}`, field: "thermodynamics", depth: 2 },

  // --- Control systems -----------------------------------------------------------------------
  { tex: String.raw`G(s) = \frac{K}{\tau s + 1}`, field: "control systems", depth: 2 },
  {
    tex: String.raw`G(s) = \frac{\omega_n^{2}}{s^{2} + 2\zeta\omega_n s + \omega_n^{2}}`,
    field: "control systems",
    depth: 1,
  },
  {
    tex: String.raw`u(t) = K_p e(t) + K_i\!\int_{0}^{t}\! e(\tau)\,d\tau + K_d\frac{de}{dt}`,
    field: "control systems",
    depth: 1,
  },

  // --- Probability and statistics ------------------------------------------------------------
  {
    tex: String.raw`f(x) = \frac{1}{\sigma\sqrt{2\pi}}\,e^{-\frac{(x-\mu)^{2}}{2\sigma^{2}}}`,
    field: "probability",
    depth: 2,
  },
  {
    tex: String.raw`\mathbb{E}[X] = \int_{-\infty}^{\infty} x\,f(x)\,dx`,
    field: "probability",
    depth: 1,
  },

  // --- Optimization ------------------------------------------------------------------------------
  { tex: String.raw`\mathcal{L}(x,\lambda) = f(x) + \lambda g(x)`, field: "optimization", depth: 1 },
  { tex: String.raw`x_{k+1} = x_k - \eta\,\nabla f(x_k)`, field: "optimization", depth: 2 },
];

/**
 * Recognisable mathematical and physical constants, at their accepted values.
 * The SI defining constants (c, h, k, N_A) are exact by definition.
 */
export type Constant = {
  symbol: string;
  value: string;
  unit?: string;
  name: string;
};

export const CONSTANTS: Constant[] = [
  { symbol: "\\pi", value: "3.14159265", name: "pi" },
  { symbol: "e", value: "2.71828183", name: "Euler's number" },
  { symbol: "\\varphi", value: "1.61803399", name: "golden ratio" },
  { symbol: "\\sqrt{2}", value: "1.41421356", name: "root two" },
  { symbol: "\\gamma", value: "0.57721566", name: "Euler–Mascheroni constant" },
  { symbol: "c", value: "2.99792458\\times10^{8}", unit: "m\\,s^{-1}", name: "speed of light" },
  { symbol: "h", value: "6.62607015\\times10^{-34}", unit: "J\\,s", name: "Planck constant" },
  { symbol: "k_B", value: "1.380649\\times10^{-23}", unit: "J\\,K^{-1}", name: "Boltzmann constant" },
  { symbol: "N_A", value: "6.02214076\\times10^{23}", unit: "mol^{-1}", name: "Avogadro constant" },
  { symbol: "\\varepsilon_0", value: "8.8541878\\times10^{-12}", unit: "F\\,m^{-1}", name: "vacuum permittivity" },
  { symbol: "\\mu_0", value: "1.25663706\\times10^{-6}", unit: "H\\,m^{-1}", name: "vacuum permeability" },
  { symbol: "R", value: "8.31446262", unit: "J\\,mol^{-1}K^{-1}", name: "molar gas constant" },
  { symbol: "\\sigma", value: "5.670374\\times10^{-8}", unit: "W\\,m^{-2}K^{-4}", name: "Stefan–Boltzmann constant" },
  { symbol: "g", value: "9.80665", unit: "m\\,s^{-2}", name: "standard gravity" },
];

/**
 * Illustrative computed quantities, shown as numbers that settle to a value.
 * No client data appears here.
 *
 * The first six were produced by running the platform's own models on the published
 * worked examples and were checked against the service, so they are reproducible:
 *   duty 30.0 % and 6.00 cycles/h   cycling_v1 at 3 min on, 7 min off
 *   dE -864.64 J                    ideal_capacitor_endpoint_v1, 800 V to 744 V, 20 mF, 8 ms
 *   COP 3.35                        cooling_cop_v1 at 0.5 kg/s, 1005 J/(kg K), 10 K, 1.5 kW
 *   T/W 1.22                        drone_hover_v1 at 1 kg and 5800 RPM
 *   d_LOS 448.1 km                  radio_horizon_v1 at 10 668 m and a 30 m mast
 * The damping ratio and natural frequency are standard illustrative control values,
 * not outputs of a model in this repository.
 */
export type Readout = {
  label: string;
  /** Rendered after the digits settle. */
  value: number;
  decimals: number;
  unit: string;
};

export const READOUTS: Readout[] = [
  { label: "duty", value: 30, decimals: 1, unit: "\\%" },  // % is a LaTeX comment; must be escaped
  { label: "cycles/h", value: 6, decimals: 2, unit: "" },
  { label: "\\Delta E", value: -864.64, decimals: 2, unit: "J" },
  { label: "COP", value: 3.35, decimals: 2, unit: "" },
  { label: "\\zeta", value: 0.707, decimals: 3, unit: "" },
  { label: "\\omega_n", value: 12.5, decimals: 1, unit: "rad/s" },
  { label: "T/W", value: 1.22, decimals: 2, unit: "" },
  { label: "d_{\\text{LOS}}", value: 448.1, decimals: 1, unit: "km" },
];
