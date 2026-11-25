import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StepIndicator from '../components/StepIndicator';
import CompassSelector from '../components/CompassSelector';
import MaterialSelect from '../components/MaterialSelect';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  getMaterials,
  getClimateProfiles,
  submitSimulation,
  submitCompare,
  pollUntilDone,
} from '../api/simulationApi';

const STEPS = ['Geometry', 'Materials', 'Orientation', 'Submit'];


const PRESETS = [
  {
    id: 'mud_brick_standard',
    name: 'Traditional Mud-Brick Shelter',
    badge: 'RECOMMENDED · LEH REGION',
    desc: 'High thermal inertia mud-brick envelope with dual south-facing glazing for maximum solar storage in high-altitude valley terrains.',
    dimensions: '6.0m × 4.0m × 3.0m',
    envelope: '30cm Mud Brick · South 180° Direct',
    config: {
      shape: 'rectangular',
      length_m: 6.0,
      width_m: 4.0,
      height_m: 3.0,
      wall_material_id: 'mud_brick',
      wall_thickness_m: 0.30,
      roof_material_id: 'mud_brick',
      roof_thickness_m: 0.20,
      floor_material_id: 'rammed_earth',
      floor_thickness_m: 0.15,
      openings: [{ type: 'window', width_m: 1.2, height_m: 1.2, count: 2, glazing_material_id: 'double_glazing' }],
      orientation_deg: 180,
      climate_profile_id: 'ladakh_winter',
      min_ambient_temp_C: -19.2,
      max_ambient_temp_C: 3.5,
      peak_solar_radiation_W_m2: 940.0,
      duration_hours: 24,
      variant_label: 'Mud-Brick Passive Shelter',
    },
  },
  {
    id: 'insulated_stone',
    name: 'Insulated Stone Alpine Unit',
    badge: 'EXTREME SUB-ZERO (-30°C)',
    desc: 'Heavy local stone masonry thermal mass reinforced with exterior insulation to endure extreme sub-zero wind chills.',
    dimensions: '8.0m × 5.0m × 3.0m',
    envelope: '35cm Granite Stone + EPS · Double Glazing',
    config: {
      shape: 'rectangular',
      length_m: 8.0,
      width_m: 5.0,
      height_m: 3.0,
      wall_material_id: 'granite_stone',
      wall_thickness_m: 0.35,
      roof_material_id: 'eps_insulation',
      roof_thickness_m: 0.25,
      floor_material_id: 'dense_concrete',
      floor_thickness_m: 0.20,
      openings: [{ type: 'window', width_m: 1.5, height_m: 1.2, count: 3, glazing_material_id: 'double_glazing' }],
      orientation_deg: 180,
      climate_profile_id: 'ladakh_winter',
      min_ambient_temp_C: -25.0,
      max_ambient_temp_C: -2.0,
      peak_solar_radiation_W_m2: 980.0,
      duration_hours: 24,
      variant_label: 'Insulated Stone Unit',
    },
  },
  {
    id: 'igloo_dome',
    name: 'Aerodynamic Igloo Dome',
    badge: 'HIGH-WIND SNOW RIDGE',
    desc: 'Hemispherical aerodynamic structure minimizing external perimeter surface area and high-velocity wind convective dissipation.',
    dimensions: '5.0m × 5.0m × 2.8m',
    envelope: 'Igloo Hemisphere · Rammed Earth Envelope',
    config: {
      shape: 'dome',
      length_m: 5.0,
      width_m: 5.0,
      height_m: 2.8,
      wall_material_id: 'rammed_earth',
      wall_thickness_m: 0.30,
      roof_material_id: 'rammed_earth',
      roof_thickness_m: 0.20,
      floor_material_id: 'rammed_earth',
      floor_thickness_m: 0.15,
      openings: [{ type: 'window', width_m: 1.0, height_m: 1.0, count: 1, glazing_material_id: 'double_glazing' }],
      orientation_deg: 180,
      climate_profile_id: 'ladakh_winter',
      min_ambient_temp_C: -22.0,
      max_ambient_temp_C: 0.0,
      peak_solar_radiation_W_m2: 900.0,
      duration_hours: 24,
      variant_label: 'Aerodynamic Igloo Dome',
    },
  },
];

const DEFAULT_FORM = {
  shape: 'rectangular',
  length_m: 6.0,
  width_m: 4.0,
  height_m: 3.0,
  wall_material_id: 'mud_brick',
  wall_thickness_m: 0.30,
  roof_material_id: 'mud_brick',
  roof_thickness_m: 0.20,
  floor_material_id: 'rammed_earth',
  floor_thickness_m: 0.15,
  openings: [
    { type: 'window', width_m: 1.2, height_m: 1.2, count: 2, glazing_material_id: 'double_glazing' }
  ],
  orientation_deg: 180,
  climate_profile_id: 'ladakh_winter',
  duration_hours: 24,
  variant_label: 'Base Design',
};

// --- Step 1: Shelter Geometry ---
function GeometryStep({ data, onChange, errors }) {
  const svgW = 240;
  const svgH = 150;
  const scale = Math.min((svgW - 50) / data.length_m, (svgH - 50) / data.width_m);
  const rectW = data.length_m * scale;
  const rectH = data.width_m * scale;
  const rx = (svgW - rectW) / 2;
  const ry = (svgH - rectH) / 2;
  const floorArea = (data.length_m * data.width_m).toFixed(1);
  const envelopeVol = (data.length_m * data.width_m * data.height_m).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Environmental Baseline Bar in Step 1 */}
      <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-800 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
              Site Meteorological Boundary Conditions
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">Leh 34.15°N · 3500m</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Min Temp */}
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Min Night Temp</span>
              <span className="text-xs font-mono font-bold text-sky-400">{data.min_ambient_temp_C ?? -19.2}°C</span>
            </div>
            <input
              type="range" min="-40" max="20" step="0.5"
              value={data.min_ambient_temp_C ?? -19.2}
              onChange={(e) => onChange('min_ambient_temp_C', parseFloat(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-slate-800 rounded cursor-pointer"
            />
          </div>

          {/* Max Temp */}
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Max Day Temp</span>
              <span className="text-xs font-mono font-bold text-amber-400">{data.max_ambient_temp_C ?? 3.5}°C</span>
            </div>
            <input
              type="range" min="-25" max="45" step="0.5"
              value={data.max_ambient_temp_C ?? 3.5}
              onChange={(e) => onChange('max_ambient_temp_C', parseFloat(e.target.value))}
              className="w-full accent-amber-500 h-1 bg-slate-800 rounded cursor-pointer"
            />
          </div>

          {/* Solar Radiation */}
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Peak Solar</span>
              <span className="text-xs font-mono font-bold text-orange-400">{(data.peak_solar_radiation_W_m2 ?? 940).toFixed(0)} W/m²</span>
            </div>
            <input
              type="range" min="100" max="1300" step="10"
              value={data.peak_solar_radiation_W_m2 ?? 940.0}
              onChange={(e) => onChange('peak_solar_radiation_W_m2', parseFloat(e.target.value))}
              className="w-full accent-orange-500 h-1 bg-slate-800 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Shelter Structural Geometry</h2>
        <p className="text-xs text-slate-500 mt-0.5">Define envelope dimensions, structural form factor, and spatial proportions</p>
      </div>

      {/* Shape Form Selector */}
      <div className="space-y-2">
        <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700">Envelope Architecture</label>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'rectangular', label: 'Alpine Rectangular', sub: 'Pitched Gable / Flat Overhang' },
            { value: 'dome', label: 'Igloo Hemisphere', sub: 'Aerodynamic Snow Arch Form' },
          ].map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onChange('shape', s.value)}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                data.shape === s.value
                  ? 'border-sky-600 bg-sky-50/70 text-sky-950 ring-2 ring-sky-500/20 shadow-sm font-semibold'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold">{s.label}</span>
                <span className={`w-2 h-2 rounded-full ${data.shape === s.value ? 'bg-sky-600' : 'bg-slate-300'}`} />
              </div>
              <p className="text-[11px] text-slate-500 font-normal">{s.sub}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Dimension Parameter Inputs */}
      <div className="space-y-4 pt-1">
        {[
          { key: 'length_m', label: 'Length (L)', sliderMin: 3, sliderMax: 50, unit: 'm', step: 0.5, desc: 'Primary south/north span' },
          { key: 'width_m',  label: 'Width (W)',  sliderMin: 3, sliderMax: 50, unit: 'm', step: 0.5, desc: 'East/west cross section' },
          { key: 'height_m', label: 'Ceiling Height (H)', sliderMin: 2, sliderMax: 20,  unit: 'm', step: 0.1, desc: 'Interior thermal clearance' },
        ].map(({ key, label, sliderMin, sliderMax, unit, step, desc }) => (
          <div key={key} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-xs font-mono font-bold text-slate-800">{label}</span>
                <span className="text-[11px] text-slate-400 block -mt-0.5">{desc}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg px-2.5 py-1 shadow-inner">
                <input
                  type="number"
                  min={0.1}
                  step={step}
                  value={data[key]}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!isNaN(v) && v > 0) onChange(key, v);
                  }}
                  className="w-16 font-mono font-bold text-sm text-right text-slate-900 focus:outline-none"
                />
                <span className="text-xs font-mono font-medium text-slate-500">{unit}</span>
              </div>
            </div>
            <input
              type="range" min={sliderMin} max={sliderMax} step={step}
              value={Math.min(data[key], sliderMax)}
              onChange={(e) => onChange(key, parseFloat(e.target.value))}
              className="w-full accent-sky-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            {errors[key] && <p className="text-rose-500 text-xs">{errors[key]}</p>}
          </div>
        ))}
      </div>

      {/* CAD Blueprint Floor Plan Preview */}
      <div className="bg-slate-950 text-slate-200 rounded-xl p-4 border border-slate-800 cad-grid-dark relative">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2 border-b border-slate-800 pb-1.5">
          <span>FLOORPLAN CAD SCHEMATIC</span>
          <span>AREA: <strong className="text-sky-400">{floorArea} m²</strong> · VOL: <strong className="text-slate-200">{envelopeVol} m³</strong></span>
        </div>

        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-xs mx-auto block">
          {/* North compass indicator in corner */}
          <g transform="translate(18, 20)">
            <circle cx="0" cy="0" r="10" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
            <line x1="0" y1="8" x2="0" y2="-8" stroke="#f43f5e" strokeWidth="1.5" strokeLinecap="round" />
            <polygon points="0,-8 -3,-3 3,-3" fill="#f43f5e" />
            <text x="0" y="4" textAnchor="middle" fontSize="6" fill="#94a3b8" fontFamily="monospace">N</text>
          </g>

          {data.shape === 'dome' ? (
            <ellipse
              cx={svgW / 2} cy={svgH / 2}
              rx={rectW / 2} ry={rectH / 2}
              fill="rgba(2, 132, 199, 0.15)" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2"
            />
          ) : (
            <rect
              x={rx} y={ry} width={rectW} height={rectH}
              fill="rgba(2, 132, 199, 0.15)" stroke="#38bdf8" strokeWidth="1.5" rx="2"
            />
          )}

          {/* Dimension Text */}
          <text x={svgW / 2} y={ry + rectH / 2 + 4} textAnchor="middle" fontSize="11" fill="#f8fafc" fontFamily="monospace" fontWeight="bold">
            {data.length_m}m × {data.width_m}m
          </text>
          
          <text x={svgW / 2} y={ry + rectH + 14} textAnchor="middle" fontSize="8" fill="#f97316" fontFamily="monospace">
            ▲ SOUTH SOLAR FACADE (180°)
          </text>
        </svg>
      </div>
    </div>
  );
}

// --- Step 2: Materials & Openings ---
function MaterialsStep({ data, onChange, materials, errors }) {
  const glazingMaterials = materials.filter((m) => m.category === 'glazing');

  const addOpening = (type) => {
    const defaultGlazing = glazingMaterials[0]?.id || glazingMaterials[0]?.material_id || 'double_glazing';
    const newOpening =
      type === 'window'
        ? { type: 'window', width_m: 1.2, height_m: 1.2, count: 1, glazing_material_id: defaultGlazing }
        : { type: 'door', width_m: 0.9, height_m: 2.1, count: 1, glazing_material_id: 'single_glazing' };
    onChange('openings', [...data.openings, newOpening]);
  };

  const updateOpening = (i, field, val) => {
    const updated = data.openings.map((o, idx) => (idx === i ? { ...o, [field]: val } : o));
    onChange('openings', updated);
  };

  const removeOpening = (i) => {
    onChange('openings', data.openings.filter((_, idx) => idx !== i));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Thermal Envelope & Materials</h2>
        <p className="text-xs text-slate-500 mt-0.5">Select high-thermal-mass building assemblies and opening fenestrations</p>
      </div>

      <div className="space-y-3.5">
        <MaterialSelect
          label="Wall Assembly Material"
          materials={materials}
          value={data.wall_material_id}
          onChange={(v) => onChange('wall_material_id', v)}
          thickness={data.wall_thickness_m}
          onThicknessChange={(v) => onChange('wall_thickness_m', v)}
          category="no_glazing"
        />
        {errors.wall_material_id && <p className="text-rose-500 text-xs">{errors.wall_material_id}</p>}

        <MaterialSelect
          label="Roof Assembly Material"
          materials={materials}
          value={data.roof_material_id}
          onChange={(v) => onChange('roof_material_id', v)}
          thickness={data.roof_thickness_m}
          onThicknessChange={(v) => onChange('roof_thickness_m', v)}
          category="no_glazing"
        />
        {errors.roof_material_id && <p className="text-rose-500 text-xs">{errors.roof_material_id}</p>}

        <MaterialSelect
          label="Foundation / Floor Slab Material"
          materials={materials}
          value={data.floor_material_id}
          onChange={(v) => onChange('floor_material_id', v)}
          thickness={data.floor_thickness_m}
          onThicknessChange={(v) => onChange('floor_thickness_m', v)}
          category="no_glazing"
        />
        {errors.floor_material_id && <p className="text-rose-500 text-xs">{errors.floor_material_id}</p>}
      </div>

      {/* Openings Section */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800">Glazing & Doors (South Facade)</h3>
            <span className="text-[11px] text-slate-500">Direct solar radiation capture elements</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addOpening('window')}
              className="px-2.5 py-1 text-xs font-mono font-medium bg-slate-900 hover:bg-slate-800 text-sky-400 rounded-lg transition-colors border border-slate-700"
            >
              + Window
            </button>
            <button
              type="button"
              onClick={() => addOpening('door')}
              className="px-2.5 py-1 text-xs font-mono font-medium bg-white hover:bg-slate-100 text-slate-700 rounded-lg transition-colors border border-slate-300"
            >
              + Door
            </button>
          </div>
        </div>

        {data.openings.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4 border border-dashed border-slate-300 rounded-lg">
            No openings added. Windows on south facade are recommended for passive solar heating.
          </p>
        )}

        <div className="space-y-2.5">
          {data.openings.map((op, i) => (
            <div key={i} className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-slate-800">
                  {op.type === 'window' ? '🪟 Window Element' : '🚪 Entry Door'} #{i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeOpening(i)}
                  className="text-rose-600 hover:text-rose-800 text-[11px] font-mono"
                >
                  Delete
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] text-slate-500 uppercase">Width (m)</span>
                  <input
                    type="number" min={0.3} max={3} step={0.1}
                    value={op.width_m}
                    onChange={(e) => updateOpening(i, 'width_m', parseFloat(e.target.value) || 0.5)}
                    className="border border-slate-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-sky-500"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] text-slate-500 uppercase">Height (m)</span>
                  <input
                    type="number" min={0.3} max={3} step={0.1}
                    value={op.height_m}
                    onChange={(e) => updateOpening(i, 'height_m', parseFloat(e.target.value) || 0.5)}
                    className="border border-slate-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-sky-500"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] text-slate-500 uppercase">Count</span>
                  <input
                    type="number" min={1} max={10} step={1}
                    value={op.count}
                    onChange={(e) => updateOpening(i, 'count', parseInt(e.target.value) || 1)}
                    className="border border-slate-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-sky-500 font-bold text-sky-700"
                  />
                </label>
              </div>

              {op.type === 'window' && (
                <div className="pt-1">
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Glazing Specification</span>
                    <select
                      value={op.glazing_material_id || 'double_glazing'}
                      onChange={(e) => updateOpening(i, 'glazing_material_id', e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1 text-xs bg-white text-slate-800 focus:ring-1 focus:ring-sky-500"
                    >
                      {glazingMaterials.map((m) => {
                        const matId = m.id || m.material_id;
                        return (
                          <option key={matId} value={matId}>{m.name} (SHGC ~{m.shgc ?? '0.65'})</option>
                        );
                      })}
                    </select>
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Step 3: Orientation & Climate ---
function OrientationStep({ data, onChange, climateProfiles, errors, compareMode, onCompareModeChange }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Solar Orientation & High-Altitude Climate</h2>
        <p className="text-xs text-slate-500 mt-0.5">Calibrate meteorological diurnal cycles, solar azimuth, and test horizon</p>
      </div>

      {/* Facade Orientation Compass */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
        <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 block mb-2 text-center">
          Solar Orientation & Facade Azimuth
        </label>
        <CompassSelector
          value={data.orientation_deg}
          onChange={(deg) => onChange('orientation_deg', deg)}
        />
      </div>

      {/* Climate Profile Selector */}
      <div className="space-y-2">
        <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 block">
          Meteorological Climate Dataset
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {climateProfiles.map((cp) => {
            const cId = cp.id || cp.profile_id;
            const isSelected = data.climate_profile_id === cId;
            return (
              <button
                key={cId}
                type="button"
                onClick={() => onChange('climate_profile_id', cId)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'border-sky-600 bg-sky-50/70 text-sky-950 ring-2 ring-sky-500/20 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="font-bold text-sm font-sans">{cp.name || cId}</p>
                  <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-sky-600' : 'bg-slate-300'}`} />
                </div>
                {cp.description && (
                  <p className="text-[11px] text-slate-500 leading-relaxed font-normal">{cp.description}</p>
                )}
              </button>
            );
          })}
        </div>
        {errors.climate_profile_id && (
          <p className="text-rose-500 text-xs mt-1">{errors.climate_profile_id}</p>
        )}
      </div>

      {/* Duration Selector */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-slate-700 uppercase">Simulation Horizon</span>
        <div className="flex gap-2">
          {[24, 48, 72].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onChange('duration_hours', h)}
              className={`px-3 py-1 rounded-md text-xs font-mono font-bold transition-all border ${
                data.duration_hours === h
                  ? 'bg-slate-900 text-sky-400 border-slate-800 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {h}h Cycle
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Toggle */}
      <div className="flex items-center gap-3 bg-slate-100/80 border border-slate-300 rounded-xl px-4 py-3">
        <input
          type="checkbox"
          id="compare-mode"
          checked={compareMode}
          onChange={(e) => onCompareModeChange(e.target.checked)}
          className="w-4 h-4 accent-sky-600 rounded"
        />
        <label htmlFor="compare-mode" className="text-xs font-semibold text-slate-800 cursor-pointer">
          Enable Comparative Multi-Design Matrix (evaluate multiple material variants in parallel)
        </label>
      </div>
    </div>
  );
}

// --- Step 4: Review & Submit ---
function ReviewStep({ data, materials, climateProfiles, compareMode, variants, onAddVariant, onRemoveVariant, onVariantChange }) {
  const mat = (id) => materials.find((m) => (m.id || m.material_id) === id)?.name || id || '-';
  const cp = (id) => climateProfiles.find((c) => (c.id || c.profile_id) === id)?.name || id || '-';
  const degLabel = (d) => `${d}° (${d === 180 ? 'South Direct' : 'Azimuth'})`;

  const rows = [
    ['Structural Form', data.shape === 'dome' ? 'Igloo Dome Hemisphere' : 'Alpine Rectangular Envelope'],
    ['Dimensions (L×W×H)', `${data.length_m}m × ${data.width_m}m × ${data.height_m}m`],
    ['Wall Assembly', `${mat(data.wall_material_id)} (${(data.wall_thickness_m * 100).toFixed(0)} cm)`],
    ['Roof Assembly', `${mat(data.roof_material_id)} (${(data.roof_thickness_m * 100).toFixed(0)} cm)`],
    ['Floor Assembly', `${mat(data.floor_material_id)} (${(data.floor_thickness_m * 100).toFixed(0)} cm)`],
    ['Fenestrations', `${data.openings.reduce((sum, o) => sum + (o.count || 1), 0)} openings total`],
    ['Solar Orientation', degLabel(data.orientation_deg)],
    ['Climate Profile', cp(data.climate_profile_id)],
    ['Transient Horizon', `${data.duration_hours} Hours`],
  ];

  const nonGlazingMaterials = materials.filter((m) => m.category !== 'glazing');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          {compareMode ? 'Multi-Variant Design Matrix' : 'Design Specification Summary'}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Verify parameters before running numerical transient computation</p>
      </div>

      {/* Specification Table */}
      <div className="rounded-xl border border-slate-200 overflow-hidden shadow-sm bg-white">
        <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
            Primary Configuration: {data.variant_label || 'Base Design'}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-600 text-white font-bold">READY</span>
        </div>
        <table className="w-full text-xs">
          <tbody>
            {rows.map(([k, v], idx) => (
              <tr key={k} className={`border-b border-slate-100 last:border-0 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                <td className="px-4 py-2 font-mono text-slate-500 font-medium w-48">{k}</td>
                <td className="px-4 py-2 font-mono text-slate-900 font-semibold">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Compare Variants Setup */}
      {compareMode && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700">Comparative Design Variants ({variants.length + 1} Total)</span>
            {variants.length < 4 && (
              <button
                type="button"
                onClick={onAddVariant}
                className="px-3 py-1 bg-slate-900 text-sky-400 border border-slate-700 rounded-lg text-xs font-mono font-medium hover:bg-slate-800"
              >
                + Add Variant
              </button>
            )}
          </div>

          {variants.map((v, i) => (
            <div key={i} className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  <span className="text-xs font-mono font-bold text-slate-900">Variant #{i + 2} Configuration</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveVariant(i)}
                  className="text-rose-600 hover:text-rose-800 text-xs font-mono font-semibold px-2 py-0.5 rounded hover:bg-rose-50 transition-colors"
                >
                  ✕ Remove
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {/* 1. Wall Assembly */}
                <div>
                  <label className="text-[10px] text-slate-600 font-mono uppercase font-bold block mb-1 flex items-center gap-1">
                    <span>🧱 Wall Assembly</span>
                  </label>
                  <select
                    value={v.wall_material_id || data.wall_material_id}
                    onChange={(e) => onVariantChange(i, 'wall_material_id', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs font-mono text-slate-800 focus:ring-1 focus:ring-sky-500 focus:border-sky-500 shadow-sm"
                  >
                    {nonGlazingMaterials.map((m) => (
                      <option key={m.id || m.material_id} value={m.id || m.material_id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Roof Assembly */}
                <div>
                  <label className="text-[10px] text-slate-600 font-mono uppercase font-bold block mb-1 flex items-center gap-1">
                    <span>🏠 Roof Assembly</span>
                  </label>
                  <select
                    value={v.roof_material_id || data.roof_material_id}
                    onChange={(e) => onVariantChange(i, 'roof_material_id', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs font-mono text-slate-800 focus:ring-1 focus:ring-sky-500 focus:border-sky-500 shadow-sm"
                  >
                    {nonGlazingMaterials.map((m) => (
                      <option key={m.id || m.material_id} value={m.id || m.material_id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Floor Plinth */}
                <div>
                  <label className="text-[10px] text-slate-600 font-mono uppercase font-bold block mb-1 flex items-center gap-1">
                    <span>🟫 Floor Plinth</span>
                  </label>
                  <select
                    value={v.floor_material_id || data.floor_material_id}
                    onChange={(e) => onVariantChange(i, 'floor_material_id', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs font-mono text-slate-800 focus:ring-1 focus:ring-sky-500 focus:border-sky-500 shadow-sm"
                  >
                    {nonGlazingMaterials.map((m) => (
                      <option key={m.id || m.material_id} value={m.id || m.material_id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 4. Solar Azimuth / Orientation */}
                <div>
                  <label className="text-[10px] text-slate-600 font-mono uppercase font-bold block mb-1 flex items-center gap-1">
                    <span>☀️ Solar Azimuth</span>
                  </label>
                  <select
                    value={v.orientation_deg ?? data.orientation_deg}
                    onChange={(e) => onVariantChange(i, 'orientation_deg', parseInt(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs font-mono text-slate-800 focus:ring-1 focus:ring-sky-500 focus:border-sky-500 shadow-sm"
                  >
                    {[
                      { deg: 180, label: '180° (South Direct - Max Solar)' },
                      { deg: 135, label: '135° (South-East - Morning Sun)' },
                      { deg: 225, label: '225° (South-West - Afternoon Sun)' },
                      { deg: 90,  label: '90° (East Direct)' },
                      { deg: 270, label: '270° (West Direct)' },
                      { deg: 0,   label: '0° (North Direct - Min Solar)' },
                      { deg: 45,  label: '45° (North-East)' },
                      { deg: 315, label: '315° (North-West)' },
                    ].map((d) => (
                      <option key={d.deg} value={d.deg}>{d.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Main InputPage ---
export default function InputPage() {
  const navigate = useNavigate();
  const [isStarted, setIsStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [compareMode, setCompareMode] = useState(false);
  const [variants, setVariants] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [climateProfiles, setClimateProfiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('Running thermal simulation...');
  const [cancelled, setCancelled] = useState(false);
  const [engine, setEngine] = useState('fdm'); 

  useEffect(() => {
    getMaterials().catch(() => {}).then((data) => {
      if (data && Array.isArray(data)) {
        setMaterials(data);
      }
    });
    getClimateProfiles().catch(() => {}).then((data) => {
      if (data && Array.isArray(data)) {
        setClimateProfiles(data);
      }
    });
  }, []);

  const onChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  
  const handleStart = (preset = null, targetStep = 0) => {
    if (preset) {
      setFormData((prev) => ({
        ...prev,
        ...preset.config,
      }));
    }
    setStep(targetStep);
    setIsStarted(true);
  };

  const validateStep = () => {
    const e = {};
    if (step === 0) {
      if (formData.length_m < 0.5) e.length_m = 'Length must be > 0.5m';
      if (formData.width_m < 0.5) e.width_m = 'Width must be > 0.5m';
      if (formData.height_m < 0.5) e.height_m = 'Height must be > 0.5m';
    }
    if (step === 1) {
      if (!formData.wall_material_id) e.wall_material_id = 'Please select a wall material';
      if (!formData.roof_material_id) e.roof_material_id = 'Please select a roof material';
      if (!formData.floor_material_id) e.floor_material_id = 'Please select a floor material';
    }
    if (step === 2) {
      if (!formData.climate_profile_id) e.climate_profile_id = 'Please select a climate profile';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validateStep()) setStep((s) => Math.min(s + 1, 3)); };
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const addVariant = () => {
    const nextNum = variants.length + 2;
    setVariants((v) => [
      ...v,
      {
        variant_label: `Variant ${nextNum}`,
        wall_material_id: formData.wall_material_id || 'mud_brick',
        roof_material_id: formData.roof_material_id || 'mud_brick',
        floor_material_id: formData.floor_material_id || 'rammed_earth',
        orientation_deg: formData.orientation_deg ?? 180,
      },
    ]);
  };

  const removeVariant = (i) => setVariants((v) => v.filter((_, idx) => idx !== i));
  const updateVariant = (i, field, val) =>
    setVariants((v) => v.map((item, idx) => (idx === i ? { ...item, [field]: val } : item)));

  const LEGACY_MAT_MAP = {
    stone_masonry: 'granite_stone',
    insulation_eps: 'eps_insulation',
    concrete: 'dense_concrete',
    triple_glazing: 'double_glazing',
  };
  const normMat = (id, fallback) => LEGACY_MAT_MAP[id] || id || fallback;

  const buildPayload = (overrides = {}) => ({
    length_m: parseFloat(formData.length_m),
    width_m: parseFloat(formData.width_m),
    height_m: parseFloat(formData.height_m),
    shape: formData.shape,
    wall_material_id: normMat(overrides.wall_material_id || formData.wall_material_id, 'mud_brick'),
    wall_thickness_m: parseFloat(formData.wall_thickness_m),
    roof_material_id: normMat(overrides.roof_material_id || formData.roof_material_id, 'mud_brick'),
    roof_thickness_m: parseFloat(formData.roof_thickness_m),
    floor_material_id: normMat(overrides.floor_material_id || formData.floor_material_id, 'rammed_earth'),
    floor_thickness_m: parseFloat(formData.floor_thickness_m),
    openings: formData.openings.map((op) => ({
      type: op.type,
      width_m: parseFloat(op.width_m || 1.0),
      height_m: parseFloat(op.height_m || 1.2),
      count: parseInt(op.count || 1),
      glazing_material_id: normMat(op.glazing_material_id, 'double_glazing'),
    })),
    orientation_deg: parseFloat(overrides.orientation_deg ?? formData.orientation_deg ?? 180),
    climate_profile_id: formData.climate_profile_id || 'ladakh_winter',
    min_ambient_temp_C: formData.min_ambient_temp_C != null ? parseFloat(formData.min_ambient_temp_C) : -19.2,
    max_ambient_temp_C: formData.max_ambient_temp_C != null ? parseFloat(formData.max_ambient_temp_C) : 3.5,
    peak_solar_radiation_W_m2: formData.peak_solar_radiation_W_m2 != null ? parseFloat(formData.peak_solar_radiation_W_m2) : 940.0,
    duration_hours: parseInt(formData.duration_hours || 24),
    variant_label: overrides.variant_label || formData.variant_label || 'Base Design',
    engine: engine,
  });

  const handleSubmit = async () => {
    setCancelled(false);
    setLoading(true);
    const engineMsg = engine === 'ansys'
      ? 'Phase 1: ANSYS building 3D shelter design... then Phase 2: FDM thermal analysis...'
      : 'Running FDM thermal simulation...';
    try {
      if (compareMode && variants.length > 0) {
        setLoadingMsg('Submitting comparison simulation...');
        const allVariants = [
          buildPayload({ variant_label: 'Base Design (Variant 1)' }),
          ...variants.map((v, i) =>
            buildPayload({
              wall_material_id: v.wall_material_id || formData.wall_material_id,
              roof_material_id: v.roof_material_id || formData.roof_material_id,
              floor_material_id: v.floor_material_id || formData.floor_material_id,
              orientation_deg: v.orientation_deg ?? formData.orientation_deg,
              variant_label: v.variant_label || `Variant ${i + 2}`,
            })
          ),
        ];
        const { job_id } = await submitCompare(allVariants);
        setLoadingMsg('Running comparative thermal simulation...');
        const compareResult = await pollUntilDone(job_id, true, () => {
          if (cancelled) throw new Error('Cancelled');
        });
        navigate('/results', { state: { compareResult, input: formData, isCompare: true } });
      } else {
        setLoadingMsg('Submitting simulation...');
        const payload = buildPayload({ variant_label: 'Custom Design' });
        const { job_id } = await submitSimulation(payload);
        setLoadingMsg(engineMsg);
        const result = await pollUntilDone(job_id, false, () => {
          if (cancelled) throw new Error('Cancelled');
        });
        navigate('/results', { state: { result, input: formData, isCompare: false } });
      }
    } catch (err) {
      setLoading(false);
      const detail = err.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : (detail ? JSON.stringify(detail) : err.message);
      if (!cancelled) alert(`Simulation error: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isStarted) {
    const presetMeta = [
      { accent: 'from-emerald-500 to-teal-500', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'home' },
      { accent: 'from-sky-500 to-indigo-500', badgeCls: 'bg-sky-50 text-sky-700 border-sky-200', icon: 'shield' },
      { accent: 'from-amber-500 to-orange-500', badgeCls: 'bg-amber-50 text-amber-700 border-amber-200', icon: 'dome' },
    ];

    return (
      <div className="max-w-6xl mx-auto pb-8 space-y-12">
        {loading && (
          <LoadingSpinner
            message={loadingMsg}
            onCancel={() => { setCancelled(true); setLoading(false); }}
          />
        )}

        {/* Full-Viewport Hero Section — Templates visible on scroll */}
        <div className="min-h-[calc(100vh-7.5rem)] flex flex-col justify-center pt-4 pb-6">
          {/* Hero Banner Card */}
          <div className="bg-slate-950 text-white rounded-3xl border border-slate-800/90 p-7 sm:p-11 relative overflow-hidden shadow-2xl cad-grid-dark">
          {/* Ambient Glow Effects */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Headline & Actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-300 text-[11px] font-mono font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  THERMA·LADAKH v4.2
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-slate-300 text-[11px] font-mono">
                  ANSYS MAPDL + ISO 13790 FDM
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold font-sans tracking-tight text-white leading-[1.15]">
                  High-Altitude{' '}
                  <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                    Passive Solar Shelter
                  </span>{' '}
                  Architecture
                </h1>
                <p className="text-sm sm:text-base text-slate-300/90 leading-relaxed font-sans max-w-xl">
                  Simulate sub-zero (-20°C to -35°C) thermal retention, 24-hour solar heat-mass lag, 3D WebGL sun tracking, and complete Ladakh construction costing before laying a single brick.
                </p>
              </div>

              {/* Primary Action Buttons */}
              <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => handleStart(null, 0)}
                  className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-mono text-sm font-bold shadow-xl shadow-sky-600/25 transition-all flex items-center justify-center gap-3 group border border-sky-400/40"
                >
                  <span>Initialize Shelter Model</span>
                  <span className="group-hover:translate-x-1 transition-transform font-mono">→</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleStart(null, 3)}
                  className="px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white font-mono text-xs font-semibold border border-slate-700 hover:border-slate-600 transition-all flex items-center justify-center gap-2"
                >
                  <span>⚡ Quick Review &amp; Simulate</span>
                </button>
              </div>
            </div>

            {/* Right Column: Live Ladakh Thermal Reference Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400 font-bold block">
                      Reference Telemetry
                    </span>
                    <span className="text-xs font-mono font-semibold text-white">
                      Leh-Ladakh · 3,524m ASL
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold">
                    ZERO-FUEL
                  </span>
                </div>

                {/* Mini 24h Thermal Wave Visual */}
                <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-800/80">
                  <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                    <span className="text-amber-300">● Inside Passive (+12°C to +18°C)</span>
                    <span className="text-sky-400">● Outside (-19.2°C)</span>
                  </div>
                  <svg viewBox="0 0 260 64" className="w-full h-14 overflow-visible">
                    <defs>
                      <linearGradient id="insideGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="42" x2="260" y2="42" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
                    <path d="M0,26 C45,28 85,12 130,10 C175,8 215,20 260,25 L260,64 L0,64 Z" fill="url(#insideGrad)" />
                    <path d="M0,26 C45,28 85,12 130,10 C175,8 215,20 260,25" fill="none" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
                    <path d="M0,56 C50,58 95,38 140,32 C185,36 220,54 260,57" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 3" strokeLinecap="round" />
                  </svg>
                </div>

                {/* 4 Compact Telemetry Metrics */}
                <div className="grid grid-cols-2 gap-2.5 font-mono">
                  <div className="bg-slate-950/70 rounded-lg p-2.5 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">Thermal Lift (ΔT)</span>
                    <span className="text-sm font-bold text-emerald-400">+15°C to +18°C</span>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg p-2.5 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">Peak Solar Flux</span>
                    <span className="text-sm font-bold text-amber-300">940 W/m²</span>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg p-2.5 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">Thermal Mass Lag</span>
                    <span className="text-sm font-bold text-sky-300">8 – 10 Hours</span>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg p-2.5 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">Heating Fuel Saved</span>
                    <span className="text-sm font-bold text-purple-300">80%+ Diesel Cut</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>

          <div className="pt-8 flex justify-center">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-400">
              <span>Scroll down for Pre-Engineered Templates</span>
              <span className="animate-bounce">↓</span>
            </span>
          </div>
        </div>

        {/* Architectural Baseline Presets Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-sky-600 block">
                Quick-Start Templates
              </span>
              <h2 className="text-base font-mono font-bold uppercase tracking-wider text-slate-900">
                Pre-Engineered Architecture Baselines
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select a validated Himalayan template to pre-load dimensions, thermal assemblies, and climate conditions
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-600 self-start sm:self-auto">
              3 Validated Templates
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            {PRESETS.map((preset, idx) => {
              const meta = presetMeta[idx % presetMeta.length];
              return (
                <div
                  key={preset.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-sky-400/70 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden group"
                >
                  <div className={`h-1.5 w-full bg-gradient-to-r ${meta.accent}`} />
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-wider ${meta.badgeCls}`}>
                          {preset.badge}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900 group-hover:text-sky-600 transition-colors">
                        {preset.name}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {preset.desc}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="text-[11px] font-mono text-slate-600 space-y-1.5 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Size:</span>
                          <span className="font-semibold text-slate-800">{preset.dimensions}</span>
                        </div>
                        <div className="text-slate-600 truncate" title={preset.envelope}>
                          <span className="text-slate-400">Spec: </span>{preset.envelope}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStart(preset, 0)}
                        className="w-full py-2.5 bg-slate-900 hover:bg-sky-600 text-white rounded-xl text-xs font-mono font-bold transition-all text-center shadow-sm flex items-center justify-center gap-2"
                      >
                        <span>Load &amp; Configure</span>
                        <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Feature Telemetry Showcase Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <span className="text-xs font-mono font-bold text-slate-900 uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              ANSYS MAPDL SOLID70
            </span>
            <p className="text-xs text-slate-500 leading-relaxed">
              3D parameterized solid volume mesh generating transient thermal conduction and nodal temperature gradients.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <span className="text-xs font-mono font-bold text-slate-900 uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              3D WebGL Sun Tracking
            </span>
            <p className="text-xs text-slate-500 leading-relaxed">
              Interactive 360° solar azimuth ray-tracing with real-time facade shading and optimal variant 3D rendering.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <span className="text-xs font-mono font-bold text-slate-900 uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Ladakh Costing &amp; PDF Report
            </span>
            <p className="text-xs text-slate-500 leading-relaxed">
              Automated INR construction budget with 35% high-altitude logistics, TiDB Cloud sync, and downloadable PDF brief.
            </p>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="max-w-3xl mx-auto py-2">
      {loading && (
        <LoadingSpinner
          message={loadingMsg}
          onCancel={() => { setCancelled(true); setLoading(false); }}
        />
      )}

      {/* Back to Landing Hub Button */}
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => setIsStarted(false)}
          className="text-xs font-mono text-slate-500 hover:text-slate-900 flex items-center gap-1.5 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
        >
          <span>←</span>
          <span>Back to Project Hub</span>
        </button>
        <span className="text-[11px] font-mono text-slate-400">Model Configuration Wizard</span>
      </div>

      {/* Stepper Header */}
      <StepIndicator steps={STEPS} currentStep={step} />

      {/* Main Form Workstation Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        {step === 0 && <GeometryStep data={formData} onChange={onChange} errors={errors} />}
        {step === 1 && <MaterialsStep data={formData} onChange={onChange} materials={materials} errors={errors} />}
        {step === 2 && (
          <OrientationStep
            data={formData}
            onChange={onChange}
            climateProfiles={climateProfiles}
            errors={errors}
            compareMode={compareMode}
            onCompareModeChange={setCompareMode}
          />
        )}
        {step === 3 && (
          <ReviewStep
            data={formData}
            materials={materials}
            climateProfiles={climateProfiles}
            compareMode={compareMode}
            variants={variants}
            onAddVariant={addVariant}
            onRemoveVariant={removeVariant}
            onVariantChange={updateVariant}
          />
        )}

        {/* Engine Mode Selector — shown on Step 4 */}
        {step === 3 && (
          <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800">Computation Engine Pipeline</span>
              <span className="text-[11px] font-mono text-slate-500">ISO 13790 Compliant</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEngine('fdm')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  engine === 'fdm'
                    ? 'bg-slate-900 border-slate-800 text-white shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm">Python FDM Solver</span>
                  <span className={`w-2 h-2 rounded-full ${engine === 'fdm' ? 'bg-sky-400' : 'bg-slate-300'}`} />
                </div>
                <p className={`text-[11px] leading-relaxed ${engine === 'fdm' ? 'text-slate-300' : 'text-slate-500'}`}>
                  Implicit 1D multi-layer finite difference solver. Fast iteration in seconds.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setEngine('ansys')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  engine === 'ansys'
                    ? 'bg-slate-900 border-slate-800 text-white shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm">ANSYS MAPDL + FEA</span>
                  <span className={`w-2 h-2 rounded-full ${engine === 'ansys' ? 'bg-amber-400' : 'bg-slate-300'}`} />
                </div>
                <p className={`text-[11px] leading-relaxed ${engine === 'ansys' ? 'text-slate-300' : 'text-slate-500'}`}>
                  3D solid parametric APDL geometry + transient thermal FEA (SOLID70 elements).
                </p>
              </button>
            </div>
          </div>
        )}


        {/* Stepper Navigation Footer */}
        <div className="flex justify-between items-center mt-8 pt-5 border-t border-slate-100">
          <button
            type="button"
            onClick={prev}
            disabled={step === 0}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-mono font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            ← Previous Step
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={next}
              className="px-6 py-2 rounded-lg bg-slate-900 text-sky-400 hover:text-white hover:bg-slate-800 text-xs font-mono font-bold transition-all shadow-sm border border-slate-800 flex items-center gap-1.5"
            >
              <span>Next Step</span>
              <span>→</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-8 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-bold transition-all shadow-md shadow-sky-600/20 flex items-center gap-2"
            >
              <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>{compareMode && variants.length > 0 ? 'Execute Comparison Simulation' : 'Execute Thermal Simulation'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
