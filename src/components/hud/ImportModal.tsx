import { Code2, Copy, FileCode2, FolderGit2, Loader2, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useCityStore } from '../../store/useCityStore';
import {
  importGitHubRepository,
  parseCustomJsonTopology,
  parseDockerCompose,
} from '../../utils/parsers';

const SAMPLE_DOCKER_COMPOSE = `version: "3.9"
services:
  edge-waf:
    image: cloudflare/cloudflared:latest
    ports: ["443:443"]
    depends_on: [api-gateway]
  api-gateway:
    image: envoyproxy/envoy:v1.29
    ports: ["8080:8080"]
    depends_on: [auth-service, ai-engine, order-service]
  auth-service:
    image: ghcr.io/acme/auth-go:latest
    depends_on: [redis-cache, postgres-db]
  ai-engine:
    image: vllm/vllm-openai:latest
    depends_on: [kafka-bus, postgres-db]
  order-service:
    image: node:22-alpine
    depends_on: [kafka-bus, redis-cache, postgres-db]
  kafka-bus:
    image: bitnami/kafka:3.7
    depends_on: [s3-lake]
  redis-cache:
    image: redis:7-alpine
  postgres-db:
    image: pgvector/pgvector:pg16
  s3-lake:
    image: minio/minio:latest`;

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportModal({ open, onClose }: ImportModalProps) {
  const topology = useCityStore((s) => s.topology);
  const loadCustomTopology = useCityStore((s) => s.loadCustomTopology);

  const [tab, setTab] = useState<'github' | 'yaml' | 'json'>('github');
  const [repoInput, setRepoInput] = useState('vercel/next.js');
  const [yamlInput, setYamlInput] = useState(SAMPLE_DOCKER_COMPOSE);
  const [jsonInput, setJsonInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleGitHubImport = async () => {
    setError(null);
    setLoading(true);
    try {
      const next = await importGitHubRepository(repoInput);
      loadCustomTopology(next);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import GitHub repository.');
    } finally {
      setLoading(false);
    }
  };

  const handleYamlImport = () => {
    setError(null);
    try {
      const next = parseDockerCompose(yamlInput);
      loadCustomTopology(next);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid YAML format.');
    }
  };

  const handleJsonImport = () => {
    setError(null);
    try {
      const next = parseCustomJsonTopology(jsonInput || JSON.stringify(topology, null, 2));
      loadCustomTopology(next);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON topology.');
    }
  };

  const copyCurrentJson = () => {
    const formatted = JSON.stringify(topology, null, 2);
    setJsonInput(formatted);
    navigator.clipboard.writeText(formatted).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-950 shadow-[0_0_60px_rgba(0,240,255,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Generate Cyber-City from Real System
            </h3>
            <p className="font-mono text-xs text-slate-400">
              Turn any GitHub repo, docker-compose.yml, or JSON topology into a live 3D metropolis
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/50 px-5">
          <button
            onClick={() => {
              setTab('github');
              setError(null);
            }}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition ${
              tab === 'github'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <FolderGit2 className="h-4 w-4" /> GitHub Repository
          </button>
          <button
            onClick={() => {
              setTab('yaml');
              setError(null);
            }}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition ${
              tab === 'yaml'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <FileCode2 className="h-4 w-4" /> docker-compose.yml
          </button>
          <button
            onClick={() => {
              setTab('json');
              setError(null);
              if (!jsonInput) setJsonInput(JSON.stringify(topology, null, 2));
            }}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition ${
              tab === 'json'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="h-4 w-4" /> JSON Blueprint
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 font-mono text-xs text-rose-300">
              {error}
            </div>
          )}

          {tab === 'github' && (
            <div className="space-y-3">
              <label className="block font-mono text-xs text-slate-300">
                Public GitHub Repository (`owner/repo` or URL)
              </label>
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="e.g. fastapi/fastapi or https://github.com/owner/repo"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400"
              />
              <div className="flex flex-wrap gap-2">
                {['vercel/next.js', 'fastapi/fastapi', 'supabase/supabase', 'immich-app/immich'].map(
                  (sample) => (
                    <button
                      key={sample}
                      onClick={() => setRepoInput(sample)}
                      className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-400 hover:border-cyan-400/50 hover:text-cyan-300"
                    >
                      {sample}
                    </button>
                  ),
                )}
              </div>
              <p className="text-xs text-slate-400">
                Inspects live repo tree via GitHub API, automatically parses `docker-compose.yml` if present, or maps directories & modules into 3D Cyber-City districts.
              </p>
              <button
                onClick={handleGitHubImport}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{loading ? 'Scanning Repository Tree...' : 'Synthesize 3D Cyber-City'}</span>
              </button>
            </div>
          )}

          {tab === 'yaml' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-mono text-xs text-slate-300">
                  Paste docker-compose.yml
                </label>
                <button
                  onClick={() => setYamlInput(SAMPLE_DOCKER_COMPOSE)}
                  className="font-mono text-[11px] text-cyan-400 hover:underline"
                >
                  Reset Sample YAML
                </button>
              </div>
              <textarea
                rows={11}
                value={yamlInput}
                onChange={(e) => setYamlInput(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 font-mono text-xs text-cyan-100 outline-none focus:border-cyan-400"
              />
              <button
                onClick={handleYamlImport}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:brightness-110"
              >
                <Sparkles className="h-4 w-4" />
                <span>Build 3D City from Compose</span>
              </button>
            </div>
          )}

          {tab === 'json' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-mono text-xs text-slate-300">
                  Live Architecture JSON (Editable)
                </label>
                <button
                  onClick={copyCurrentJson}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-cyan-300 hover:border-cyan-400"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copied ? 'Copied!' : 'Copy Current City'}</span>
                </button>
              </div>
              <textarea
                rows={11}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 font-mono text-xs text-indigo-100 outline-none focus:border-cyan-400"
              />
              <button
                onClick={handleJsonImport}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                <Sparkles className="h-4 w-4" />
                <span>Apply JSON Blueprint</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
