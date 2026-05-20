type RequestPreviewProps = {
  payload: Record<string, unknown>
}

export function RequestPreview({ payload }: RequestPreviewProps) {
  return (
    <section className="rounded-xl border border-[#1E2329] bg-[#121518] p-6">
      <div className="mb-4">
        <h3 className="text-sm font-medium uppercase tracking-wider text-[#848E9C]">
          Request Preview
        </h3>
        <p className="mt-1 text-sm text-[#848E9C]">
          This is what will be sent to the FastAPI backend.
        </p>
      </div>

      <pre className="max-h-[360px] overflow-auto rounded-lg border border-[#1E2329] bg-[#0A0C0E] p-4 font-mono text-xs leading-6 text-[#ECE1D1]">
        {JSON.stringify(payload, null, 2)}
      </pre>
    </section>
  )
}