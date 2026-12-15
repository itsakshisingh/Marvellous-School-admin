import React, { useState } from 'react';

const InstructionAssignmentDemo = () => {
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [instructions, setInstructions] = useState([
    { _id: '1', title: 'General Exam Instructions', content: 'Please read all instructions carefully...' },
    { _id: '2', title: 'Math Exam Guidelines', content: 'Calculator allowed, show all work...' },
    { _id: '3', title: 'Programming Exam Rules', content: 'No internet access, no external resources...' }
  ]);
  const [currentInstructions, setCurrentInstructions] = useState('');

  const handleTemplateSelect = (templateId) => {
    const selected = instructions.find(inst => inst._id === templateId);
    if (selected) {
      setCurrentInstructions(selected.content);
      setSelectedTemplate(templateId);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2>🎯 Instruction Assignment Demo</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
          📋 Choose Instruction Template:
        </label>
        <select 
          value={selectedTemplate}
          onChange={(e) => handleTemplateSelect(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            border: '2px solid #e5e7eb', 
            borderRadius: '8px',
            fontSize: '14px'
          }}
        >
          <option value="">Select a template...</option>
          {instructions.map(inst => (
            <option key={inst._id} value={inst._id}>
              📄 {inst.title}
            </option>
          ))}
        </select>
      </div>

      {selectedTemplate && (
        <div style={{ 
          padding: '12px', 
          background: '#10b981', 
          color: 'white', 
          borderRadius: '8px', 
          marginBottom: '20px',
          textAlign: 'center'
        }}>
          ✅ Template Applied: {instructions.find(inst => inst._id === selectedTemplate)?.title}
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
          📝 Exam Instructions (Can be customized):
        </label>
        <textarea
          value={currentInstructions}
          onChange={(e) => setCurrentInstructions(e.target.value)}
          style={{ 
            width: '100%', 
            height: '150px', 
            padding: '10px', 
            border: '2px solid #e5e7eb', 
            borderRadius: '8px',
            fontSize: '14px',
            resize: 'vertical'
          }}
          placeholder="Instructions will appear here when you select a template..."
        />
      </div>

      <div style={{ 
        padding: '20px', 
        background: '#f3f4f6', 
        borderRadius: '8px',
        border: '2px dashed #d1d5db'
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '10px' }}>🚀 How It Works:</h3>
        <ol style={{ paddingLeft: '20px', margin: 0 }}>
          <li>Select an instruction template from dropdown</li>
          <li>Content automatically fills in the text area</li>
          <li>You can customize the instructions as needed</li>
          <li>When exam is created, instructions are saved</li>
        </ol>
      </div>

      <div style={{ 
        padding: '20px', 
        background: '#dcfce7', 
        borderRadius: '8px',
        border: '2px solid #22c55e'
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '10px', color: '#166534' }}>✅ System Status:</h3>
        <ul style={{ paddingLeft: '20px', margin: 0, color: '#166534' }}>
          <li>✅ Backend: Instructions field exists in exam model</li>
          <li>✅ API: Create/Update endpoints support instructions</li>
          <li>✅ Frontend: Template selection working</li>
          <li>✅ Database: Instructions saved as string</li>
        </ul>
      </div>
    </div>
  );
};

export default InstructionAssignmentDemo;
