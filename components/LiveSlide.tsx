const slideItems = [
  { title: 'Kho A', value: '1,240', subtitle: 'Tổng tồn', color: 'bg-indigo-500' },
  { title: 'Kho B', value: '1,030', subtitle: 'Tổng tồn', color: 'bg-emerald-500' },
  { title: 'Kho C', value: '870', subtitle: 'Tổng tồn', color: 'bg-orange-500' },
  { title: 'Kho D', value: '950', subtitle: 'Tổng tồn', color: 'bg-sky-500' }
];

export function LiveSlide() {
  return (
    <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Xem nhanh kho</h2>
        <p className="text-sm text-slate-600">Slide các kho và trạng thái tồn</p>
      </div>
      <div className="space-y-4">
        {slideItems.map((item) => (
          <div key={item.title} className="rounded-3xl p-5 shadow-sm" style={{ backgroundColor: 'rgba(241, 245, 249, .9)' }}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-slate-500">{item.title}</p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">{item.value}</p>
              </div>
              <div className={`${item.color} h-14 w-14 rounded-3xl`} />
            </div>
            <p className="mt-4 text-sm text-slate-600">{item.subtitle}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
