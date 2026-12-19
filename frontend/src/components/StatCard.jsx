
export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBackground,
}) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="text-3xl font-bold text-slate-800 mt-3">
            {value}
          </h3>
          <p className="text-xs text-slate-500 mt-2">{description}</p>
        </div>

        <div className={`p-3 rounded-xl ${iconBackground} ${iconColor}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}
