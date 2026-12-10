import { useRef, useState } from "react";
import {
  analyzeSource,
  convertSource,
  getConversionTargets,
} from "../application/workflow";
import type { AnalysisResult, ConversionResult } from "../application/result-types";
import { DIAGRAM_TYPES, type DiagramType } from "../shared/types";

const EXAMPLE_INPUT = `System = (ref A par ref B) >> ref Done
A = i1 >> C
B = i2 >> C
Done = i3`;

function analysisLabel(result: AnalysisResult | null): string {
  if (!result) return "Ready. Enter equations or import a text file.";
  if (!result.syntaxValid) return "Syntax errors found.";
  if (result.status === "valid_complete") return "Valid and complete.";
  if (result.status === "valid_incomplete") return "Valid but incomplete.";
  return "Syntax is valid. Semantic completeness has not been checked.";
}

function conversionLabel(result: ConversionResult | null): string {
  if (!result) return "Choose a target form to convert the current equations.";
  if (result.status === "syntax_error") {
    return "Conversion stopped because the input has syntax errors.";
  }
  if (result.status === "unsupported") {
    return "Conversion stopped because the input has errors or an unsupported construct.";
  }
  return result.reparsed
    ? `Output generated and parsed again for ${result.target}.`
    : "Output was not generated because target validation failed.";
}

export default function App() {
  const [sourceType, setSourceType] = useState<DiagramType>("SMD");
  const [targetType, setTargetType] = useState<DiagramType>("AD");
  const [input, setInput] = useState(EXAMPLE_INPUT);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [conversion, setConversion] = useState<ConversionResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateInput = (value: string) => {
    setInput(value);
    setAnalysis(null);
    setConversion(null);
    setFileError(null);
    setFileName(null);
  };

  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      setInput(text);
      setFileName(file.name);
      setFileError(null);
      setAnalysis(null);
      setConversion(null);
    } catch {
      setFileError(`Could not read ${file.name}. Choose a UTF-8 text file and try again.`);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const checkSyntax = () => {
    setAnalysis(analyzeSource(input));
    setConversion(null);
  };

  const runConversion = (target: DiagramType) => {
    const result = convertSource(input, sourceType, target);
    setAnalysis(analyzeSource(input));
    setConversion(result);
  };

  const diagnostics = conversion?.diagnostics ?? analysis?.diagnostics ?? [];

  return (
    <main className="page-shell">
      <header className="hero">
        <p className="eyebrow">Process Algebra Tooling</p>
        <h1>Parser and Converter</h1>
        <p>
          Validate process algebra equations and apply target-specific
          sequence, state-machine, and activity-diagram transformations.
        </p>
      </header>

      <section className="workspace" aria-label="Process algebra workspace">
        <div className="toolbar">
          <label>
            Source form
            <select
              value={sourceType}
              onChange={(event) => {
                const nextSource = event.target.value as DiagramType;
                setSourceType(nextSource);
                if (targetType === nextSource) {
                  const fallbackTarget = getConversionTargets(nextSource)[0];
                  if (fallbackTarget) setTargetType(fallbackTarget);
                }
                setConversion(null);
              }}
            >
              {DIAGRAM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            Import text file
          </button>
          <input
            ref={fileInputRef}
            className="visually-hidden"
            type="file"
            accept=".txt,text/plain"
            aria-label="Choose a process algebra text file"
            onChange={(event) => void importFile(event.target.files?.[0])}
          />
          <button type="button" onClick={checkSyntax}>
            Check input
          </button>
        </div>
        {fileName && <p className="file-note">Imported: {fileName}</p>}
        {fileError && (
          <p className="notice notice-error" role="alert">
            {fileError}
          </p>
        )}

        <label className="editor-label" htmlFor="equation-input">
          Input equations
        </label>
        <textarea
          id="equation-input"
          value={input}
          onChange={(event) => updateInput(event.target.value)}
          spellCheck={false}
          aria-describedby="analysis-status"
        />

        <div className="status" id="analysis-status" role="status" aria-live="polite">
          <strong>Analysis:</strong> {analysisLabel(analysis)}
        </div>

        <div className="conversion-actions" aria-label="Conversion">
          <label htmlFor="conversion-target">Convert To</label>
          <select
            id="conversion-target"
            value={targetType}
            onChange={(event) => {
              setTargetType(event.target.value as DiagramType);
              setConversion(null);
            }}
          >
            {getConversionTargets(sourceType).map((target) => (
              <option key={target} value={target}>
                {target}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => runConversion(targetType)}
            aria-label={`Convert from ${sourceType} to ${targetType}`}
          >
            Convert
          </button>
        </div>

        <div className="status conversion-status" role="status" aria-live="polite">
          <strong>Conversion:</strong> {conversionLabel(conversion)}
        </div>
        {conversion?.appliedRules.length ? (
          <p className="rule-note">
            Rules applied: {conversion.appliedRules.join(", ")}
          </p>
        ) : null}

        <label className="editor-label" htmlFor="conversion-output">
          Converted equations
        </label>
        <textarea
          id="conversion-output"
          value={conversion?.output ?? ""}
          readOnly
          spellCheck={false}
          placeholder="Output appears only when every construct has a supported rule and reparsing succeeds."
        />

        {diagnostics.length > 0 && (
          <section className="diagnostics" aria-label="Diagnostics">
            <h2>Diagnostics</h2>
            <ul>
              {diagnostics.map((diagnostic, index) => (
                <li
                  className={`diagnostic diagnostic-${diagnostic.severity}`}
                  key={`${diagnostic.code}-${diagnostic.equationName ?? ""}-${index}`}
                >
                  <strong>{diagnostic.code}</strong>
                  {diagnostic.equationName && <span> · {diagnostic.equationName}</span>}
                  <p>{diagnostic.message}</p>
                  {diagnostic.span && (
                    <small>
                      Line {diagnostic.span.start.line}, column {diagnostic.span.start.column}
                    </small>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </main>
  );
}
