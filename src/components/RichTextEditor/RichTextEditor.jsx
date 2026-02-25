import { useRef, useEffect } from 'react';
import './RichTextEditor.css';

export default function RichTextEditor({ value, onChange, placeholder, minHeight = '300px' }) {
  const editorRef = useRef(null);

  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const insertList = (type) => {
    execCommand(type === 'ul' ? 'insertUnorderedList' : 'insertOrderedList');
  };

  const changeColor = (type) => {
    const color = prompt(`Enter ${type} color (e.g., #ff0000 or red):`);
    if (color) {
      execCommand(type === 'text' ? 'foreColor' : 'backColor', color);
    }
  };

  return (
    <div className="rich-text-editor">
      <div className="rte-toolbar">
        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => execCommand('bold')}
            className="rte-btn"
            title="Bold (Ctrl+B)"
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            onClick={() => execCommand('italic')}
            className="rte-btn"
            title="Italic (Ctrl+I)"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            onClick={() => execCommand('underline')}
            className="rte-btn"
            title="Underline (Ctrl+U)"
          >
            <u>U</u>
          </button>
          <button
            type="button"
            onClick={() => execCommand('strikeThrough')}
            className="rte-btn"
            title="Strikethrough"
          >
            <s>S</s>
          </button>
        </div>

        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'h1')}
            className="rte-btn"
            title="Heading 1"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'h2')}
            className="rte-btn"
            title="Heading 2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'h3')}
            className="rte-btn"
            title="Heading 3"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'p')}
            className="rte-btn"
            title="Paragraph"
          >
            P
          </button>
        </div>

        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => insertList('ul')}
            className="rte-btn"
            title="Bullet List"
          >
            • List
          </button>
          <button
            type="button"
            onClick={() => insertList('ol')}
            className="rte-btn"
            title="Numbered List"
          >
            1. List
          </button>
        </div>

        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => execCommand('justifyLeft')}
            className="rte-btn"
            title="Align Left"
          >
            ⬅
          </button>
          <button
            type="button"
            onClick={() => execCommand('justifyCenter')}
            className="rte-btn"
            title="Align Center"
          >
            ↔
          </button>
          <button
            type="button"
            onClick={() => execCommand('justifyRight')}
            className="rte-btn"
            title="Align Right"
          >
            ➡
          </button>
        </div>

        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => changeColor('text')}
            className="rte-btn"
            title="Text Color"
          >
            🎨 A
          </button>
          <button
            type="button"
            onClick={() => changeColor('background')}
            className="rte-btn"
            title="Background Color"
          >
            🎨 BG
          </button>
        </div>

        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => execCommand('removeFormat')}
            className="rte-btn"
            title="Clear Formatting"
          >
            🧹
          </button>
        </div>
      </div>

      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="rte-content"
        style={{ minHeight }}
        data-placeholder={placeholder}
      />
    </div>
  );
}
