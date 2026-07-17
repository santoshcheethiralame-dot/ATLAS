import React, { createContext, useContext, useState, useEffect } from 'react';

const NotesContext = createContext();

export const useNotes = () => {
  const context = useContext(NotesContext);
  if (!context) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return context;
};

const STORAGE_KEY = 'mldl_resource_notes';

export const NotesProvider = ({ children }) => {
  // Map of `${category}_${url}` -> { text, updatedAt }
  const [notes, setNotes] = useState({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setNotes(JSON.parse(saved));
    } catch (error) {
      console.error('Error loading notes:', error);
      setNotes({});
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (error) {
      console.error('Error saving notes:', error);
    }
  }, [notes]);

  const noteKey = (category, url) => `${category}_${url}`;

  const getNote = (category, url) => notes[noteKey(category, url)]?.text || '';

  const setNote = (category, url, text) => {
    const key = noteKey(category, url);
    setNotes((prev) => {
      const nextNotes = { ...prev };
      if (text && text.trim()) {
        nextNotes[key] = { text, updatedAt: new Date().toISOString() };
      } else {
        delete nextNotes[key];
      }
      return nextNotes;
    });
  };

  const notesCount = Object.keys(notes).length;

  return (
    <NotesContext.Provider value={{ getNote, setNote, notesCount }}>
      {children}
    </NotesContext.Provider>
  );
};

export default NotesContext;
