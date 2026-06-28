import React, { useState, useMemo } from 'react';
import { TECHNICAL_SPECS, SpecSection } from '../data/specsData';
import { 
  FileText, Users, GitFork, Layout, CheckSquare, 
  List, Shield, Database, Briefcase, Code, 
  Cpu, Sliders, AlertTriangle, Search, Copy, Check, BookOpen
} from 'lucide-react';

// Map icon names to Lucide icons
const iconMap: { [key: string]: React.ComponentType<any> } = {
  FileText,
  Users,
  GitFork,
  Layout,
  CheckSquare,
  List,
  Shield,
  Database,
  Briefcase,
  Code,
  Cpu,
  Sliders,
  AlertTriangle
};

interface SpecsViewerProps {
  activeSectionId?: string;
}

export default function SpecsViewer({ activeSectionId }: SpecsViewerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState(activeSectionId || TECHNICAL_SPECS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (section: SpecSection) => {
    navigator.clipboard.writeText(section.content.trim());
    setCopiedId(section.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSpecs = useMemo(() => {
    if (!searchTerm.trim()) return TECHNICAL_SPECS;
    const term = searchTerm.toLowerCase();
    return TECHNICAL_SPECS.filter(spec => 
      spec.title.toLowerCase().includes(term) ||
      spec.subtitle.toLowerCase().includes(term) ||
      spec.content.toLowerCase().includes(term)
    );
  }, [searchTerm]);

  const activeSpec = useMemo(() => {
    return TECHNICAL_SPECS.find(s => s.id === selectedSectionId) || TECHNICAL_SPECS[0];
  }, [selectedSectionId]);

  // Quick helper to render standard markdown structures into beautiful JSX
  const renderFormattedContent = (text: string) => {
    const lines = text.split('\n');
    let insideCodeBlock = false;
    let codeBlockContent: string[] = [];
    let codeLanguage = '';
    
    let insideTable = false;
    let tableHeaders: string[] = [];
    let tableRows: string[][] = [];

    const elements: React.ReactNode[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code blocks handler
      if (line.trim().startsWith('```')) {
        if (insideCodeBlock) {
          // Close block
          insideCodeBlock = false;
          const fullCode = codeBlockContent.join('\n');
          elements.push(
            <div key={`code-${i}`} className="my-5 rounded-lg overflow-hidden border border-slate-700 font-mono text-sm bg-slate-950 text-slate-100 shadow-lg">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-400">
                <span>{codeLanguage.toUpperCase() || 'CODE'}</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(fullCode);
                    alert('Código copiado al portapapeles!');
                  }}
                  className="flex items-center gap-1 hover:text-white transition-colors"
                >
                  <Copy size={13} />
                  Copiar
                </button>
              </div>
              <pre className="p-4 overflow-x-auto whitespace-pre leading-relaxed scrollbar-thin">
                <code className="text-emerald-400">{fullCode}</code>
              </pre>
            </div>
          );
          codeBlockContent = [];
        } else {
          insideCodeBlock = true;
          codeLanguage = line.replace('```', '').trim();
        }
        continue;
      }

      if (insideCodeBlock) {
        codeBlockContent.push(line);
        continue;
      }

      // Table handler (very basic markdown table parser)
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        if (!insideTable) {
          insideTable = true;
          tableHeaders = line.split('|').map(s => s.trim()).filter(s => s !== '');
          tableRows = [];
        } else {
          if (line.includes('---') || line.includes(':---')) {
            // Separator line, ignore
            continue;
          }
          const row = line.split('|').map(s => s.trim()).filter(s => s !== '');
          if (row.length > 0) {
            tableRows.push(row);
          }
        }
        continue;
      } else {
        if (insideTable) {
          // Render table
          insideTable = false;
          elements.push(
            <div key={`table-${i}`} className="my-6 overflow-x-auto rounded-lg border border-slate-200 shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm text-slate-700">
                <thead className="bg-slate-50 font-semibold text-slate-900">
                  <tr>
                    {tableHeaders.map((h, idx) => (
                      <th key={idx} className="px-4 py-3 border-b border-slate-200">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {tableRows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                      {row.map((cell, cIdx) => {
                        const isSi = cell === 'SÍ';
                        const isNo = cell === 'NO';
                        return (
                          <td key={cIdx} className="px-4 py-3">
                            {isSi ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">SÍ</span>
                            ) : isNo ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-rose-100 text-rose-800">NO</span>
                            ) : cell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
          tableHeaders = [];
          tableRows = [];
        }
      }

      const trimmedLine = line.trim();

      // Heading 3
      if (trimmedLine.startsWith('### ')) {
        elements.push(
          <h3 key={i} className="text-lg font-bold text-slate-900 mt-8 mb-3 flex items-center border-b pb-1 border-slate-100">
            {trimmedLine.replace('### ', '')}
          </h3>
        );
        continue;
      }

      // Heading 2
      if (trimmedLine.startsWith('## ')) {
        elements.push(
          <h2 key={i} className="text-xl font-bold text-slate-900 mt-8 mb-4 border-l-4 border-sky-600 pl-3">
            {trimmedLine.replace('## ', '')}
          </h2>
        );
        continue;
      }

      // Heading 1
      if (trimmedLine.startsWith('# ')) {
        elements.push(
          <h1 key={i} className="text-2xl font-black text-slate-900 mt-8 mb-4">
            {trimmedLine.replace('# ', '')}
          </h1>
        );
        continue;
      }

      // Bullet items
      if (trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ')) {
        const itemText = trimmedLine.substring(2);
        // Check for inline bold text e.g., **Texto:**
        const boldMatch = itemText.match(/^\*\*([^*]+)\*\*:(.*)$/);
        if (boldMatch) {
          elements.push(
            <li key={i} className="ml-5 list-disc text-slate-700 leading-relaxed my-1.5">
              <strong className="text-slate-900">{boldMatch[1]}:</strong>{boldMatch[2]}
            </li>
          );
        } else {
          elements.push(
            <li key={i} className="ml-5 list-disc text-slate-700 leading-relaxed my-1.5">
              {itemText}
            </li>
          );
        }
        continue;
      }

      // Ordered list items
      const orderedMatch = trimmedLine.match(/^(\d+)\.\s(.*)$/);
      if (orderedMatch) {
        const itemText = orderedMatch[2];
        const boldMatch = itemText.match(/^\*\*([^*]+)\*\*:(.*)$/);
        elements.push(
          <li key={i} className="ml-5 list-decimal text-slate-700 leading-relaxed my-1.5">
            {boldMatch ? (
              <>
                <strong className="text-slate-900">{boldMatch[1]}:</strong>{boldMatch[2]}
              </>
            ) : itemText}
          </li>
        );
        continue;
      }

      // Normal paragraph
      if (trimmedLine.length > 0) {
        // Replace simple backticks with standard code style
        let formattedText: React.ReactNode = trimmedLine;
        if (trimmedLine.includes('`')) {
          const parts = trimmedLine.split('`');
          formattedText = parts.map((part, index) => {
            if (index % 2 === 1) {
              return <code key={index} className="px-1.5 py-0.5 rounded font-mono text-xs text-rose-600 bg-rose-50 border border-rose-100">{part}</code>;
            }
            return part;
          });
        }
        elements.push(
          <p key={i} className="text-slate-600 leading-relaxed my-3">{formattedText}</p>
        );
      }
    }

    return elements;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-10rem)]" id="specs-viewer-section">
      {/* Sidebar: Navigation List */}
      <div className="lg:col-span-4 bg-white border border-slate-100 rounded-xl p-5 shadow-sm flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-3.5 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Buscar en entregables..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:bg-white transition-all"
            id="docs-search-input"
          />
        </div>

        <div className="overflow-y-auto max-h-[30rem] lg:max-h-[36rem] flex flex-col gap-1 pr-1 scrollbar-thin">
          {filteredSpecs.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              No se encontraron coincidencias.
            </div>
          ) : (
            filteredSpecs.map((spec) => {
              const IconComp = iconMap[spec.icon] || BookOpen;
              const isSelected = spec.id === selectedSectionId;
              return (
                <button
                  key={spec.id}
                  onClick={() => setSelectedSectionId(spec.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg flex items-start gap-3 transition-all ${
                    isSelected 
                      ? 'bg-sky-50 border-l-4 border-sky-600 text-sky-950 font-medium' 
                      : 'hover:bg-slate-50 text-slate-700 border-l-4 border-transparent'
                  }`}
                  id={`btn-spec-nav-${spec.id}`}
                >
                  <IconComp className={`mt-0.5 shrink-0 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} size={18} />
                  <div>
                    <div className="text-sm font-semibold">{spec.title}</div>
                    <div className="text-xs text-slate-400 font-normal line-clamp-1">{spec.subtitle}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-slate-100 text-xs text-slate-400 flex items-center gap-1.5">
          <BookOpen size={14} />
          <span>Prototipo de Ingeniería de Software</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="lg:col-span-8 bg-white border border-slate-100 rounded-xl p-6 md:p-8 shadow-sm flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
          <div>
            <span className="px-2.5 py-1 rounded bg-sky-50 text-sky-700 font-mono text-xs font-semibold uppercase tracking-wider">
              Entregable Técnico
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-2">{activeSpec.title}</h2>
            <p className="text-sm text-slate-500 mt-1">{activeSpec.subtitle}</p>
          </div>
          <button
            onClick={() => handleCopy(activeSpec)}
            className={`shrink-0 flex items-center justify-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold transition-all ${
              copiedId === activeSpec.id 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
            id={`btn-copy-spec-${activeSpec.id}`}
          >
            {copiedId === activeSpec.id ? <Check size={16} /> : <Copy size={16} />}
            {copiedId === activeSpec.id ? '¡Copiado!' : 'Copiar Texto'}
          </button>
        </div>

        <div className="py-6 flex-1 text-slate-800 overflow-y-auto max-h-[38rem] scrollbar-thin">
          {renderFormattedContent(activeSpec.content)}
        </div>
      </div>
    </div>
  );
}
