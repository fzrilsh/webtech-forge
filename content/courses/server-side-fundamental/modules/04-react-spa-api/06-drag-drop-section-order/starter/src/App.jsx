import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function App() {
  const [sections, setSections] = useState([]);
  const [draggedId, setDraggedId] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');

  // TODO: ambil GET /api/sections di useEffect, tangani onDragStart, onDragOver (preventDefault), onDrop -> update state & PUT /api/sections/reorder
  return (
    <div>
      <ul data-testid="section-list">
        {sections.map((sec, idx) => (
          <li key={sec.id} data-testid="section-item" data-section-id={sec.id} draggable={true}>
            {idx + 1}. {sec.title}
          </li>
        ))}
      </ul>
      {saveStatus && <p data-testid="save-status">{saveStatus}</p>}
    </div>
  );
}
