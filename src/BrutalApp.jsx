import { Route, Routes } from 'react-router-dom';
import PrerequisiteRoadmap from './components/PrerequisiteRoadmap';
import MachineLearningRoadmap from './components/MachineLearningRoadmap';
import DeepLearning from './components/DeepLearningRoadmap';
import GenerativeAIRoadmap from './components/GenerativeAIRoadmap';
import MLOpsRoadmap from './components/MLOpsRoadmap';
import AISafetyRoadmap from './components/AISafetyRoadmap';
import MLSysDesignRoadmap from './components/MLSysDesignRoadmap';
import RLRoadmap from './components/RLRoadmap';
import SysDesignRoadmap from './components/SysDesignRoadmap';
import FoundationsRoadmap from './components/FoundationsRoadmap';
import DSARoadmap from './components/DSARoadmap';
import ResearchPaper from './components/ResearchPaper';
import HomePage from './components/HomePage';
import Books from './components/Books';
import QuestionBank from './components/QuestionBank';
import Search from './components/Search';
import LearnerDashboard from './components/LearnerDashboard';
import Bookmarks from './components/Bookmarks';
import Error404 from './components/Error404';
import CommandPalette from './components/CommandPalette';

const AtlasApp = () => (
  <>
    <CommandPalette />
    <Routes>
      <Route path="/" element={<HomePage />} />

      {/* The eight tracks */}
      <Route path="/prerequisites" element={<PrerequisiteRoadmap />} />
      <Route path="/machinelearning" element={<MachineLearningRoadmap />} />
      <Route path="/deeplearning" element={<DeepLearning />} />
      <Route path="/genai" element={<GenerativeAIRoadmap />} />
      <Route path="/mlops" element={<MLOpsRoadmap />} />
      <Route path="/ai-safety" element={<AISafetyRoadmap />} />
      <Route path="/ml-system-design" element={<MLSysDesignRoadmap />} />
      <Route path="/reinforcement-learning" element={<RLRoadmap />} />
      <Route path="/researchpapers" element={<ResearchPaper />} />

      {/* Engineering (non-ML) */}
      <Route path="/foundations" element={<FoundationsRoadmap />} />
      <Route path="/dsa" element={<DSARoadmap />} />
      <Route path="/system-design" element={<SysDesignRoadmap />} />

      {/* Tools */}
      <Route path="/dashboard" element={<LearnerDashboard />} />
      <Route path="/bookmarks" element={<Bookmarks />} />
      <Route path="/search" element={<Search />} />
      <Route path="/books" element={<Books />} />
      <Route path="/questionbank" element={<QuestionBank />} />

      <Route path="*" element={<Error404 />} />
    </Routes>
  </>
);

export default AtlasApp;
