export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^prisma$': '<rootDir>/prisma/index.ts',
    '^prisma/(.*)$': '<rootDir>/prisma/$1',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1',
    '^@config/(.*)$': './src/config/$1',
    '^src/(.*)$': '<rootDir>/src/$1',
  },
};
