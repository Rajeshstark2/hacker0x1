import React, { useState, useEffect, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Heading from '@tiptap/extension-heading';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import {
  BoldIcon as Bold,
  ItalicIcon as Italic,
  ListBulletIcon as List,
  QueueListIcon as ListOrdered,
  ChatBubbleLeftIcon as Quote,
  CodeBracketIcon as Code,
  PhotoIcon as ImageIcon,
  LinkIcon,
  TableCellsIcon as TableIcon,
  ArrowLeftIcon as AlignLeft, // Use a valid icon for left alignment
  Bars3CenterLeftIcon as AlignCenter, // Use a valid icon for center alignment
  ArrowRightIcon as AlignRight, // Use a valid icon for right alignment
  Bars3Icon as AlignJustify, // Use a valid icon for justify alignment
  MinusIcon as Minus,
  EyeIcon as Eye,
  EyeSlashIcon as EyeOff,
  ArrowDownTrayIcon as Download,
  ArrowUpTrayIcon as Upload,
  PlayIcon as Play,
  DocumentTextIcon as FileText
} from '@heroicons/react/24/outline';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  autoSave?: boolean;
  autoSaveInterval?: number;
  onPreview?: (content: string) => void;
  className?: string;
}

const MenuBar = ({ editor }: { editor: any }) => {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  const addLink = () => {
    if (linkUrl) {
      editor.chain().focus().setLink({ href: linkUrl }).run();
      setLinkUrl('');
      setShowLinkInput(false);
    }
  };

  const addImage = () => {
    if (imageUrl) {
      editor.chain().focus().setImage({ src: imageUrl }).run();
      setImageUrl('');
      setShowImageInput(false);
    }
  };

  const addTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const addColumnBefore = () => {
    editor.chain().focus().addColumnBefore().run();
  };

  const addColumnAfter = () => {
    editor.chain().focus().addColumnAfter().run();
  };

  const deleteColumn = () => {
    editor.chain().focus().deleteColumn().run();
  };

  const addRowBefore = () => {
    editor.chain().focus().addRowBefore().run();
  };

  const addRowAfter = () => {
    editor.chain().focus().addRowAfter().run();
  };

  const deleteRow = () => {
    editor.chain().focus().deleteRow().run();
  };

  const deleteTable = () => {
    editor.chain().focus().deleteTable().run();
  };

  const addYouTubeEmbed = () => {
    const videoId = prompt('Enter YouTube Video ID:');
    if (videoId) {
      const embedUrl = `https://www.youtube.com/embed/${videoId}`;
      editor.chain().focus().setImage({ 
        src: embedUrl, 
        alt: 'YouTube Video',
        class: 'youtube-embed'
      }).run();
    }
  };

  if (!editor) {
    return null;
  }

  return (
    <div className="border-b border-green-400/30 bg-black/20 p-2 rounded-t-lg">
      <div className="flex flex-wrap gap-1 items-center">
        {/* Text Formatting */}
        <div className="flex gap-1 border-r border-green-400/30 pr-2">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('bold') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Bold"
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('italic') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Italic"
          >
            <Italic className="h-4 w-4" />
          </button>
        </div>

        {/* Headers */}
        <div className="flex gap-1 border-r border-green-400/30 pr-2">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('heading', { level: 1 }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Heading 1"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('heading', { level: 2 }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Heading 2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('heading', { level: 3 }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Heading 3"
          >
            H3
          </button>
        </div>

        {/* Lists */}
        <div className="flex gap-1 border-r border-green-400/30 pr-2">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('bulletList') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Bullet List"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('orderedList') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Numbered List"
          >
            <ListOrdered className="h-4 w-4" />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex gap-1 border-r border-green-400/30 pr-2">
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive({ textAlign: 'left' }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Align Left"
          >
            <AlignLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive({ textAlign: 'center' }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Align Center"
          >
            <AlignCenter className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive({ textAlign: 'right' }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Align Right"
          >
            <AlignRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive({ textAlign: 'justify' }) ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Justify"
          >
            <AlignJustify className="h-4 w-4" />
          </button>
        </div>

        {/* Special Elements */}
        <div className="flex gap-1 border-r border-green-400/30 pr-2">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('blockquote') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Blockquote"
          >
            <Quote className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('codeBlock') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Code Block"
          >
            <Code className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className="p-2 rounded hover:bg-green-400/20 text-white"
            title="Horizontal Rule"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {/* Media */}
        <div className="flex gap-1 border-r border-green-400/30 pr-2">
          <button
            type="button"
            onClick={() => setShowImageInput(true)}
            className="p-2 rounded hover:bg-green-400/20 text-white"
            title="Add Image"
          >
            <ImageIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowLinkInput(true)}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('link') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Add Link"
          >
            <LinkIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={addTable}
            className={`p-2 rounded hover:bg-green-400/20 ${editor.isActive('table') ? 'bg-green-400/30 text-green-400' : 'text-white'}`}
            title="Add Table"
          >
            <TableIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={addYouTubeEmbed}
            className="p-2 rounded hover:bg-green-400/20 text-white"
            title="Add YouTube Video"
          >
            <Play className="h-4 w-4" />
          </button>
        </div>

        {/* Table Controls - Only show when table is active */}
        {editor.isActive('table') && (
          <div className="flex gap-1 border-r border-green-400/30 pr-2">
            <button
              type="button"
              onClick={addColumnBefore}
              className="p-2 rounded hover:bg-green-400/20 text-white text-xs"
              title="Add Column Before"
            >
              +Col←
            </button>
            <button
              type="button"
              onClick={addColumnAfter}
              className="p-2 rounded hover:bg-green-400/20 text-white text-xs"
              title="Add Column After"
            >
              +Col→
            </button>
            <button
              type="button"
              onClick={deleteColumn}
              className="p-2 rounded hover:bg-green-400/20 text-white text-xs"
              title="Delete Column"
            >
              -Col
            </button>
            <button
              type="button"
              onClick={addRowBefore}
              className="p-2 rounded hover:bg-green-400/20 text-white text-xs"
              title="Add Row Before"
            >
              +Row↑
            </button>
            <button
              type="button"
              onClick={addRowAfter}
              className="p-2 rounded hover:bg-green-400/20 text-white text-xs"
              title="Add Row After"
            >
              +Row↓
            </button>
            <button
              type="button"
              onClick={deleteRow}
              className="p-2 rounded hover:bg-green-400/20 text-white text-xs"
              title="Delete Row"
            >
              -Row
            </button>
            <button
              type="button"
              onClick={deleteTable}
              className="p-2 rounded hover:bg-red-400/20 text-red-400 text-xs"
              title="Delete Table"
            >
              ×Table
            </button>
          </div>
        )}

        {/* Link Input */}
        {showLinkInput && (
          <div className="flex gap-1 items-center">
            <input
              type="url"
              placeholder="Enter URL..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="bg-black border border-green-400 text-white px-2 py-1 rounded text-sm w-48"
            />
            <button
              type="button"
              onClick={addLink}
              className="bg-green-400 text-black px-2 py-1 rounded text-sm font-bold"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowLinkInput(false)}
              className="bg-gray-600 text-white px-2 py-1 rounded text-sm"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Image Input */}
        {showImageInput && (
          <div className="flex gap-1 items-center">
            <input
              type="url"
              placeholder="Enter image URL..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="bg-black border border-green-400 text-white px-2 py-1 rounded text-sm w-48"
            />
            <button
              type="button"
              onClick={addImage}
              className="bg-green-400 text-black px-2 py-1 rounded text-sm font-bold"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowImageInput(false)}
              className="bg-gray-600 text-white px-2 py-1 rounded text-sm"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  content,
  onChange,
  placeholder = 'Start writing your lesson content...',
  autoSave = true,
  autoSaveInterval = 30000, // 30 seconds
  onPreview,
  className = ''
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false, // Disable the default heading to use our custom one
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
      }),
      Heading.configure({
        levels: [1, 2, 3, 4, 5, 6],
        HTMLAttributes: {
          class: 'font-bold',
        },
      }),
      Image.configure({
        allowBase64: true,
        inline: true,
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-cyan-400 hover:text-cyan-300 underline',
        },
      }),
      Table.configure({
        resizable: true,
        handleWidth: 5,
        cellMinWidth: 100,
        lastColumnResizable: true,
        HTMLAttributes: {
          class: 'border-collapse border border-green-400/30 w-full table-auto',
        },
      }),
      TableRow.configure({
        HTMLAttributes: {
          class: 'border-b border-green-400/30',
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          class: 'bg-green-400/20 text-green-400 font-bold border border-green-400/30 p-2',
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: 'border border-green-400/30 p-2 min-w-[100px]',
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: 'is-editor-empty',
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
      setIsDirty(true);
    },
  });

  // Auto-save functionality
  useEffect(() => {
    if (!autoSave || !isDirty) return;

    const timer = setTimeout(() => {
      if (editor && isDirty) {
        setLastSaved(new Date());
        setIsDirty(false);
        console.log('Auto-saved content');
      }
    }, autoSaveInterval);

    return () => clearTimeout(timer);
  }, [editor, isDirty, autoSave, autoSaveInterval]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!editor) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Headers
      if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
          case '1':
            event.preventDefault();
            editor.chain().focus().toggleHeading({ level: 1 }).run();
            break;
          case '2':
            event.preventDefault();
            editor.chain().focus().toggleHeading({ level: 2 }).run();
            break;
          case '3':
            event.preventDefault();
            editor.chain().focus().toggleHeading({ level: 3 }).run();
            break;
          case 'b':
            event.preventDefault();
            editor.chain().focus().toggleBold().run();
            break;
          case 'i':
            event.preventDefault();
            editor.chain().focus().toggleItalic().run();
            break;
        }
      }

      // Table shortcuts
      if (editor.isActive('table')) {
        if (event.key === 'Tab') {
          event.preventDefault();
          // Navigate to next cell (basic implementation)
          const { from, to } = editor.state.selection;
          const $pos = editor.state.doc.resolve(from);
          const table = $pos.node(-1);
          if (table.type.name === 'table') {
            // Simple navigation - move cursor to next position
            const nextPos = from + 1;
            if (nextPos < editor.state.doc.content.size) {
              editor.chain().focus().setTextSelection(nextPos).run();
            }
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [editor]);

  // Export functions
  const exportAsMarkdown = useCallback(() => {
    if (editor) {
      const html = editor.getHTML();
      const markdown = html
        .replace(/<h1>(.*?)<\/h1>/g, '# $1\n')
        .replace(/<h2>(.*?)<\/h2>/g, '## $1\n')
        .replace(/<h3>(.*?)<\/h3>/g, '### $1\n')
        .replace(/<p>(.*?)<\/p>/g, '$1\n\n')
        .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
        .replace(/<em>(.*?)<\/em>/g, '*$1*')
        .replace(/<ul>(.*?)<\/ul>/g, '$1')
        .replace(/<li>(.*?)<\/li>/g, '- $1\n')
        .replace(/<blockquote>(.*?)<\/blockquote>/g, '> $1\n')
        .replace(/<code>(.*?)<\/code>/g, '`$1`')
        .replace(/<pre><code.*?>(.*?)<\/code><\/pre>/g, '```\n$1\n```')
        .replace(/<[^>]*>/g, '');
      
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lesson-content.md';
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [editor]);

  const exportAsHTML = useCallback(() => {
    if (editor) {
      const html = editor.getHTML();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lesson-content.html';
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [editor]);

  const importContent = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && editor) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        editor.commands.setContent(content);
        if (onChange) onChange(content);
      };
      reader.readAsText(file);
    }
  }, [editor, onChange]);

  if (!editor) {
    return null;
  }

  return (
    <div className={`bg-[#232b39] border border-green-400 rounded-lg overflow-hidden ${className}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 bg-black/20 border-b border-green-400/30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={`flex items-center gap-1 px-3 py-1 rounded text-sm font-mono ${
              showPreview ? 'bg-green-400 text-black' : 'bg-gray-600 text-white hover:bg-gray-500'
            }`}
          >
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </button>
          
          {onPreview && (
            <button
              onClick={() => onPreview(editor.getHTML())}
              className="flex items-center gap-1 px-3 py-1 rounded text-sm font-mono bg-cyan-600 text-white hover:bg-cyan-500"
            >
              <Play className="h-4 w-4" />
              Preview as Student
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {lastSaved && (
            <span className="text-xs text-green-400 font-mono">
              Last saved: {lastSaved.toLocaleTimeString()}
            </span>
          )}
          
          <button
            onClick={exportAsMarkdown}
            className="flex items-center gap-1 px-3 py-1 rounded text-sm font-mono bg-blue-600 text-white hover:bg-blue-500"
            title="Export as Markdown"
          >
            <Download className="h-4 w-4" />
            Export MD
          </button>
          
          <button
            onClick={exportAsHTML}
            className="flex items-center gap-1 px-3 py-1 rounded text-sm font-mono bg-purple-600 text-white hover:bg-purple-500"
            title="Export as HTML"
          >
            <Download className="h-4 w-4" />
            Export HTML
          </button>
          
          <label className="flex items-center gap-1 px-3 py-1 rounded text-sm font-mono bg-orange-600 text-white hover:bg-orange-500 cursor-pointer">
            <Upload className="h-4 w-4" />
            Import
            <input
              type="file"
              accept=".html,.md,.txt"
              onChange={importContent}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Editor Layout */}
      <div className={`${showPreview ? 'grid grid-cols-1 lg:grid-cols-2 gap-4' : ''}`}>
        {/* Editor */}
        <div className="min-h-[400px]">
          <MenuBar editor={editor} />
          <div className="p-4">
            <EditorContent 
              editor={editor} 
              className="prose prose-invert max-w-none focus:outline-none"
            />
          </div>
        </div>

        {/* Live Preview */}
        {showPreview && (
          <div className="min-h-[400px] border-l border-green-400/30">
            <div className="p-4 bg-black/20 border-b border-green-400/30">
              <h3 className="text-lg font-bold text-green-400 font-mono">Live Preview</h3>
            </div>
            <div 
              className="p-4 prose prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: editor.getHTML() }}
            />
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between p-2 bg-black/20 border-t border-green-400/30 text-xs text-muted-foreground font-mono">
        <div className="flex items-center gap-4">
          <span>Words: {editor.storage.characterCount?.words() || 0}</span>
          <span>Characters: {editor.storage.characterCount?.characters() || 0}</span>
          {isDirty && <span className="text-yellow-400">• Unsaved changes</span>}
        </div>
        <div className="flex items-center gap-2">
          <span>Ctrl+1/2/3: Headers | Ctrl+B/I: Bold/Italic | Tab: Navigate table</span>
        </div>
      </div>
    </div>
  );
};

export default RichTextEditor; 