/** Jest config for gateway/API tests (rootDir = gateways/).
 *
 *  - Plain node environment, no jsdom.
 *  - Babel transform so tests run without a full TS build step.
 *  - The @serviceops/* tsconfig path aliases are mapped to lightweight stubs
 *    so route modules can be loaded without touching the database or
 *    session infrastructure. Tests override the stubs with jest.mock()
 *    factories where they need spies.
 */
/** @type {import('jest').Config} */
module.exports = {
  displayName: 'gateways',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/**/*.spec.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transform: {
    '^.+\\.[tj]sx?$': [
      'babel-jest',
      {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          '@babel/preset-typescript',
        ],
      },
    ],
  },
  moduleNameMapper: {
    '^@serviceops/database$': '<rootDir>/test-stubs/database.stub.ts',
    '^@serviceops/middleware$': '<rootDir>/test-stubs/middleware.stub.ts',
  },
  // index.ts is a pure re-export barrel (`export *`) with no instrumentable
  // statements, so it is excluded from the coverage gate.
  collectCoverageFrom: ['api/admin/AdminControls/*.ts', '!api/admin/AdminControls/index.ts'],
  coveragePathIgnorePatterns: ['/node_modules/'],
};
