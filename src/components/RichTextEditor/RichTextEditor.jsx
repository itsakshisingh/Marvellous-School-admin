import { useRef, useEffect } from 'react';
import './RichTextEditor.css';

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Type your message here...',
  minHeight = '240px',
}) {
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

  const execCommand = (command, val = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, val);
    editorRef.current?.focus();
    handleInput();
  };

  const insertList = (type) => {
    execCommand(type === 'ul' ? 'insertUnorderedList' : 'insertOrderedList');
  };

  return (
    <div className="rich-text-editor">
      <div className="rte-toolbar">
        {/* Basic Text Formatting */}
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

        {/* Headings */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'h1')}
            className="rte-btn text-xs font-bold"
            title="Heading 1"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'h2')}
            className="rte-btn text-xs font-bold"
            title="Heading"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => execCommand('formatBlock', 'h3')}
            className="rte-btn text-xs font-bold"
            title="Subheading"
          >
            H3
          </button>
        </div>

        {/* Lists */}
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

        {/* Alignment */}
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
        </div>

        {/* Clear */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            onClick={() => execCommand('removeFormat')}
            className="rte-btn text-xs"
            title="Clear Formatting"
          >
            Clear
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
