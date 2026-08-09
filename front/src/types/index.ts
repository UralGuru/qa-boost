export interface TestCase {
  id: string;
  title: string;
  steps: TestStep[];
  status: 'Draft' | 'Approved';
  jiraKey?: string;
}

export type TestStep = SharedStep | SimpleStep;

export interface SharedStep {
  type: 'shared';
  key: string;
  parameters: Record<string, string>;
}

export interface SimpleStep {
  type: 'simple';
  description: string;
  expectedResult: string;
}

export interface FewShotExample {
  id: string;
  name: string;
  requirements: string;
  testCaseJson: string;
  tags: string[];
  enabled: boolean;
}

export interface SharedStepCatalog {
  key: string;
  name: string;
  parameters: string[];
}

export interface GenerateTestCaseRequest {
  requirements: string;
  projectId: string;
  folderTreeId: string;
  mode: 'shared-only' | 'simple-only' | 'mixed';
  fewShotExamples: FewShotExample[];
}

export interface GenerateTestCaseResponse {
  testCase: TestCase;
  unresolvedSteps?: string[];
  parameterWarnings?: ParameterWarning[];
  verificationReport?: VerificationReport;
}

export interface ParameterWarning {
  stepIndex: number;
  stepKey: string;
  unknownParameters: string[];
}

export interface VerificationReport {
  coveredScenarios: string[];
  missingScenarios: string[];
  duplicateSteps: number[][];
}
