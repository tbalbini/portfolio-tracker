import { getThesisData } from "@/actions/portfolio-actions";
import { ThesisEditor } from "@/components/ThesisEditor";

export default async function TesisPage() {
  const thesis = await getThesisData();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Tesis de inversión</h2>
        <p className="mt-1 text-slate-500">
          Configura pesos objetivo, límites, aporte mensual y estado de cada tesis.
        </p>
      </div>

      <ThesisEditor initialThesis={thesis} />
    </div>
  );
}
