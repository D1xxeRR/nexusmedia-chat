const SidebarSkeleton = () => {
  const skeletons = Array(8).fill(null);

  return (
    <div className="flex flex-col gap-2 p-3">
      {skeletons.map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-2">
          <div className="skeleton w-10 h-10 rounded-full shrink-0" />
          <div className="flex flex-col gap-1 flex-1">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton h-3 w-16 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default SidebarSkeleton;
