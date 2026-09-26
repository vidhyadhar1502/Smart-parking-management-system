import React, { useEffect, useState } from 'react';
import { JavaBlueprintFile, javaBlueprintApi } from '../services/api';
import { Copy, Check, FileCode, Database, Terminal, CheckSquare, Square, FolderTree } from 'lucide-react';

const PHASES = [
  { num: 1, title: 'Backend Project & Database Configuration', active: true },
  { num: 2, title: 'JPA Entities & Relationships', active: true },
  { num: 3, title: 'Spring Data JPA Repositories', active: true },
  { num: 4, title: 'Services & Parking Business Logic', active: true },
  { num: 5, title: 'Authentication & JWT Security', active: true },
  { num: 6, title: 'REST Controllers & OpenAPI Docs', active: true },
  { num: 7, title: 'React + Vite Frontend Architecture', active: true },
  { num: 8, title: 'Frontend-to-Backend API Integration', active: true },
  { num: 9, title: 'User & Admin Analytics Dashboards', active: true },
  { num: 10, title: 'JUnit 5 & Mockito Testing Suite', active: true },
  { num: 11, title: 'Global Error Handling & Hardening', active: true },
  { num: 12, title: 'Final UI Polish & Documentation', active: true },
];

export const JavaPhaseExplorer: React.FC = () => {
  const [files, setFiles] = useState<JavaBlueprintFile[]>([]);
  const [phaseFilter, setPhaseFilter] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<JavaBlueprintFile | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
    7: true,
  });

  useEffect(() => {
    javaBlueprintApi.getFiles().then((list) => {
      setFiles(list);
      const initial = list.find((f) => f.phase === 4) || list[0];
      if (initial) setSelectedFile(initial);
    });
  }, []);

  const filteredFiles = files.filter((f) => phaseFilter === 0 || f.phase === phaseFilter);

  const handleSelectPhase = (phaseNum: number) => {
    setPhaseFilter(phaseNum);
    const firstInPhase = files.find((f) => phaseNum === 0 || f.phase === phaseNum);
    if (firstInPhase) setSelectedFile(firstInPhase);
  };

  const handleCopy = () => {
    if (!selectedFile) return;
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const checklist = [
    'Phase 1–3: pom.xml, MySQL schema.sql/data.sql, 8 JPA Entities, and 8 Spring Data Repositories verified',
    'Phase 4: Dynamic Fee Calculation (CAR ₹30 1st hr + ₹20/hr) and 9-step transactional reservation logic verified',
    'Phase 5: BCrypt password hashing, JWT token signing, and ROLE_USER / ROLE_ADMIN Spring Security filter verified',
    'Phase 6: REST Controllers (/api/auth, /api/parking, /api/reservations, /api/payments, /api/admin) verified',
    'Phase 7–9: React + Vite Live Deck, User Portal, and Admin Analytics Console with Recharts verified',
    'Phase 10–12: JUnit 5 + Mockito test suite, @RestControllerAdvice error handler, and README verified',
  ];

  return (
    <div className="space-y-6">
      {/* Phase Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-emerald-700 font-semibold">
              Academic Java Full-Stack Blueprint · All 12 Phases Completed & Verified
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Complete Spring Boot 3.x Backend & React Frontend Source Explorer (Phases 1–12)
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Click any phase below (Phase 01 through Phase 12) to inspect and copy the complete Java 17 + Spring Boot 3.3.4 and React + TypeScript source files.
            </p>
          </div>
          <div className="text-right font-mono text-xs text-slate-500">
            <div>Java 17 · Spring Boot 3.3.4 · MySQL 8</div>
            <div className="mt-0.5">{files.length} Project Files Generated</div>
          </div>
        </div>

        {/* 12-Phase Roadmap Strip */}
        <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {PHASES.map((p) => {
            const isSelected = phaseFilter === p.num;
            return (
              <button
                key={p.num}
                type="button"
                disabled={!p.active}
                onClick={() => p.active && handleSelectPhase(p.num)}
                className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-700 text-white font-semibold'
                    : p.active
                    ? 'border-slate-900 bg-slate-900 text-white font-medium hover:bg-slate-800 cursor-pointer'
                    : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                }`}
              >
                <div className="font-mono text-[11px] opacity-80">
                  Phase {String(p.num).padStart(2, '0')} {p.active ? '✓' : ''}
                </div>
                <div className="mt-0.5 line-clamp-1">{p.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Folder Structure & Code Viewer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Folder Structure & File Selector */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FolderTree className="w-4 h-4 text-slate-700" />
                <span>
                  {phaseFilter === 0 ? 'All Generated Files' : `Phase ${phaseFilter} Files`} ({filteredFiles.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSelectPhase(phaseFilter === 0 ? 3 : 0)}
                className="text-xs font-mono text-emerald-700 hover:underline"
              >
                {phaseFilter === 0 ? 'Filter by Phase' : 'Show All (27)'}
              </button>
            </div>

            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredFiles.map((file) => {
                const active = selectedFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFile(file)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-slate-900 text-white font-medium'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="truncate">
                      <div className="font-mono font-medium">
                        [P{file.phase}] {file.title}
                      </div>
                      <div className={`text-[11px] truncate mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {file.path}
                      </div>
                    </div>
                    <FileCode className="w-4 h-4 shrink-0 mt-0.5 opacity-75" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Folder Tree Reference */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
              <Database className="w-4 h-4 text-slate-700" />
              <span>Complete Full-Stack Package Tree (P1–P12)</span>
            </div>
            <pre className="text-xs font-mono text-slate-700 bg-slate-50 p-3.5 rounded-lg overflow-x-auto leading-relaxed border border-slate-200">
{`smart-parking-backend/
├── pom.xml & README.md
└── src/
    ├── main/java/com/smartparking/
    │   ├── SmartParkingApplication.java
    │   ├── config/ (CorsConfig, OpenApiConfig)
    │   ├── entity/ (8 Entities + 10 Enums)
    │   ├── repository/ (8 Spring Data JPA Repos)
    │   ├── dto/ (AuthDtos, ParkingDtos)
    │   ├── mapper/ (EntityMapper)
    │   ├── service/ (Auth, Fee, Reservation, Payment)
    │   ├── security/ (JwtTokenProvider, Filter, Config)
    │   ├── controller/ (Auth, Parking, Reservation, Admin)
    │   └── exception/ (GlobalExceptionHandler + Custom)
    ├── main/resources/ (application.properties, schema.sql, data.sql)
    └── test/java/com/smartparking/service/ (JUnit 5 + Mockito)`}
            </pre>
          </div>
        </div>

        {/* Right Column: Code Viewer */}
        <div className="lg:col-span-8 space-y-6">
          {selectedFile && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
                <div>
                  <div className="font-mono text-sm font-semibold text-slate-900">{selectedFile.path}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{selectedFile.description}</p>
                </div>
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                      <span>Copy File</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-5 text-xs font-mono text-slate-800 bg-white overflow-x-auto max-h-[540px] leading-relaxed">
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          )}

          {/* Commands & Verification Checklist */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                <Terminal className="w-4 h-4 text-slate-700" />
                <span>Commands to Validate Entities & Repositories</span>
              </div>
              <pre className="text-xs font-mono text-slate-800 bg-slate-50 p-3.5 rounded-lg border border-slate-200 overflow-x-auto leading-relaxed">
{`# Compile all Entities, Enums & JPA Repositories
cd smart-parking-backend
mvn clean compile

# Verify Hibernate schema validation & query parsing
mvn spring-boot:run`}
              </pre>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-sm font-semibold text-slate-900 mb-3">
                Phase 2 & 3 Verification Checklist
              </div>
              <div className="space-y-2">
                {checklist.map((item, idx) => {
                  const isDone = !!checkedItems[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleCheck(idx)}
                      className="w-full text-left flex items-start gap-2.5 text-xs text-slate-700 hover:text-slate-900 py-1"
                    >
                      {isDone ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className={isDone ? 'line-through text-slate-400' : ''}>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
