import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { TestCase, FewShotExample, SharedStepCatalog } from '../types';

interface AppState {
  // Test Case Generator State
  currentTestCase: TestCase | null;
  requirements: string;
  selectedProjectId: string | null;
  selectedFolderTreeId: string | null;
  generationMode: 'shared-only' | 'simple-only' | 'mixed';
  
  // Few-Shot Examples
  fewShotExamples: FewShotExample[];
  
  // Catalog
  sharedStepCatalog: SharedStepCatalog[];
  
  // UI State
  isGenerating: boolean;
  isExporting: boolean;
  
  // Actions
  setCurrentTestCase: (testCase: TestCase | null) => void;
  setRequirements: (requirements: string) => void;
  setSelectedProject: (projectId: string | null) => void;
  setSelectedFolder: (folderTreeId: string | null) => void;
  setGenerationMode: (mode: 'shared-only' | 'simple-only' | 'mixed') => void;
  setFewShotExamples: (examples: FewShotExample[]) => void;
  toggleFewShotExample: (id: string) => void;
  addFewShotExample: (example: FewShotExample) => void;
  removeFewShotExample: (id: string) => void;
  setSharedStepCatalog: (catalog: SharedStepCatalog[]) => void;
  setIsGenerating: (isGenerating: boolean) => void;
  setIsExporting: (isExporting: boolean) => void;
}

const initialState: Omit<AppState, keyof Pick<AppState, 
  | 'setCurrentTestCase' | 'setRequirements' | 'setSelectedProject' | 'setSelectedFolder'
  | 'setGenerationMode' | 'setFewShotExamples' | 'toggleFewShotExample'
  | 'addFewShotExample' | 'removeFewShotExample' | 'setSharedStepCatalog'
  | 'setIsGenerating' | 'setIsExporting'
>> = {
  currentTestCase: null,
  requirements: '',
  selectedProjectId: null,
  selectedFolderTreeId: null,
  generationMode: 'mixed',
  fewShotExamples: [],
  sharedStepCatalog: [],
  isGenerating: false,
  isExporting: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialState,
      
      setCurrentTestCase: (testCase) => set({ currentTestCase: testCase }),
      
      setRequirements: (requirements) => set({ requirements }),
      
      setSelectedProject: (projectId) => set({ selectedProjectId: projectId }),
      
      setSelectedFolder: (folderTreeId) => set({ selectedFolderTreeId: folderTreeId }),
      
      setGenerationMode: (mode) => set({ generationMode: mode }),
      
      setFewShotExamples: (examples) => set({ fewShotExamples: examples }),
      
      toggleFewShotExample: (id) => set((state) => ({
        fewShotExamples: state.fewShotExamples.map(ex =>
          ex.id === id ? { ...ex, enabled: !ex.enabled } : ex
        ),
      })),
      
      addFewShotExample: (example) => set((state) => ({
        fewShotExamples: [...state.fewShotExamples, example],
      })),
      
      removeFewShotExample: (id) => set((state) => ({
        fewShotExamples: state.fewShotExamples.filter(ex => ex.id !== id),
      })),
      
      setSharedStepCatalog: (catalog) => set({ sharedStepCatalog: catalog }),
      
      setIsGenerating: (isGenerating) => set({ isGenerating }),
      
      setIsExporting: (isExporting) => set({ isExporting }),
    }),
    
    {
      name: 'qa-boost-storage',
      partialize: (state) => ({
        fewShotExamples: state.fewShotExamples,
        selectedProjectId: state.selectedProjectId,
        selectedFolderTreeId: state.selectedFolderTreeId,
        generationMode: state.generationMode,
      }),
    }
  )
);
