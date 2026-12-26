import { useEffect, useRef, useState } from 'react';
import { createDeptTwin, type DeptTwinController } from '../scene/createDeptTwin';
import type { Department, DepartmentId, DepartmentRuntimeState } from '../types';

interface DeptViewportProps {
  departments: Department[];
  runtime: DepartmentRuntimeState[];
  selectedDeptId: DepartmentId | null;
  highlightedDeptIds: DepartmentId[];
  flyTargetDeptId: DepartmentId | null;
  flyNonce: number;
  orbActivity: 'idle' | 'thinking' | 'speaking' | 'alert';
  voiceLevelSubscribe?: (cb: (level: number) => void) => () => void;
  onSelectDepartment: (deptId: DepartmentId) => void;
  onSelectCore: () => void;
}

const STATUS_COLOR: Record<DepartmentRuntimeState['status'], string> = {
  healthy: 'text-cyan-300',
  degraded: 'text-amber-300',
  critical: 'text-red-300',
};

const STATUS_TEXT: Record<DepartmentRuntimeState['status'], string> = {
  healthy: 'Healthy',
  degraded: 'Active Alert',
  critical: 'Incident',
};

export function DeptViewport({
  departments,
  runtime,
  selectedDeptId,
  highlightedDeptIds,
  flyTargetDeptId,
  flyNonce,
  orbActivity,
  voiceLevelSubscribe,
  onSelectDepartment,
  onSelectCore,
}: DeptViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<DeptTwinController | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onDeptRef = useRef(onSelectDepartment);
  onDeptRef.current = onSelectDepartment;
  const onCoreRef = useRef(onSelectCore);
  onCoreRef.current = onSelectCore;

  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const controller = createDeptTwin({
        container,
        departments,
        initialRuntime: runtime,
        onDepartmentSelect: (deptId) => onDeptRef.current(deptId),
        onCoreSelect: () => onCoreRef.current(),
        onLabelPositions: (positions) => {
          positions.forEach((p) => {
            const el = labelRefs.current[p.id];
            if (!el) return;
            if (!p.visible) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
              return;
            }
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -100%)`;
          });
        },
        onContextLost: () => setWebglFailed(true),
        onContextRestored: () => setWebglFailed(false),
      });
      controllerRef.current = controller;
    } catch {
      setWebglFailed(true);
    }

    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.updateState({
      runtime,
      selectedDeptId,
      highlightedDeptIds,
      orbActivity,
    });
  }, [runtime, selectedDeptId, highlightedDeptIds, orbActivity]);

  useEffect(() => {
    if (flyNonce === 0) return;
    controllerRef.current?.flyToDepartment(flyTargetDeptId);
  }, [flyTargetDeptId, flyNonce]);

  useEffect(() => {
    if (!voiceLevelSubscribe) return;
    return voiceLevelSubscribe((level) => {
      controllerRef.current?.setVoiceLevel(level);
    });
  }, [voiceLevelSubscribe]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050A14]">
      <div ref={mountRef} className="w-full h-full" />

      {!webglFailed && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Central HeyBrain Core label */}
          <button
            ref={(el) => {
              labelRefs.current.heyb_core = el;
            }}
            type="button"
            onClick={onSelectCore}
            className="pointer-events-auto absolute top-0 left-0 rounded-md border border-cyan-400/50 bg-[#061527]/92 px-3 py-1.5 text-center transition-colors hover:border-cyan-300 whitespace-nowrap"
            style={{ willChange: 'transform', opacity: 0 }}
          >
            <div className="font-display text-xs font-bold tracking-wide text-cyan-100">
              HeyBrain Core · CEO
            </div>
            <div className="text-[10px] font-mono text-cyan-300/90">
              5 Chiefs · 7 Depts · 99 Agents
            </div>
          </button>

          {/* 7 Department Hub labels */}
          {departments.map((dept) => {
            const rt = runtime.find((r) => r.id === dept.id);
            const status = rt?.status ?? 'healthy';
            const isSelected = selectedDeptId === dept.id;
            const isHighlighted = highlightedDeptIds.includes(dept.id);

            return (
              <button
                key={dept.id}
                ref={(el) => {
                  labelRefs.current[dept.id] = el;
                }}
                type="button"
                onClick={() => onSelectDepartment(dept.id)}
                className={`pointer-events-auto absolute top-0 left-0 rounded-md border px-2.5 py-1 text-left transition-colors whitespace-nowrap ${
                  status === 'critical'
                    ? 'border-red-500/70 bg-[#2a0b10]/92 text-red-100'
                    : isSelected || isHighlighted
                      ? 'border-cyan-400/75 bg-[#0a2136]/92 text-cyan-50'
                      : 'border-slate-400/20 bg-[#070f1e]/88 text-slate-100 hover:border-cyan-400/50'
                }`}
                style={{ willChange: 'transform', opacity: 0 }}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight">
                  <span className="font-mono text-[10px] text-slate-400">{dept.number}</span>
                  <span className="font-display tracking-wide">{dept.shortName}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-mono">
                  <span className="uppercase text-slate-300">{dept.chiefId}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-300">{dept.headcount}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className={STATUS_COLOR[status]}>{STATUS_TEXT[status]}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {webglFailed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050A14] p-8 text-center">
          <p className="font-display text-lg text-slate-100">
            3D 7-Department Hub Unavailable
          </p>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            WebGL rendering is unavailable on this browser. Select any department below to
            inspect its agents, HeyBrain context, and live controls.
          </p>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl w-full">
            {departments.map((d) => {
              const rt = runtime.find((r) => r.id === d.id);
              const status = rt?.status ?? 'healthy';
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDepartment(d.id)}
                  className="hud-surface rounded-lg p-3 text-left hover:border-cyan-400/60"
                >
                  <div className="text-xs font-medium text-slate-100">{d.shortName}</div>
                  <div className={`mt-1 text-[11px] font-mono ${STATUS_COLOR[status]}`}>
                    {d.chiefId.toUpperCase()} · {d.headcount} · {STATUS_TEXT[status]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
