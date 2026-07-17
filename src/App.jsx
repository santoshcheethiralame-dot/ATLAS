import { BrowserRouter as Router } from 'react-router-dom';
import { BookmarksProvider } from './contexts/BookmarksContext';
import { NotesProvider } from './contexts/NotesContext';
import { GamificationProvider } from './contexts/GamificationContext';
import AtlasApp from './BrutalApp';

const App = () => (
  <GamificationProvider>
    <BookmarksProvider>
      <NotesProvider>
        <Router>
          <div className="min-h-screen">
            <AtlasApp />
          </div>
        </Router>
      </NotesProvider>
    </BookmarksProvider>
  </GamificationProvider>
);

export default App;
