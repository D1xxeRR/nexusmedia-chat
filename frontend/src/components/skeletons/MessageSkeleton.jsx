const MessageSkeleton = () => {
  const skeletons = Array(5).fill(null);

  return (
    <div className="flex flex-col gap-4 p-4">
      {skeletons.map((_, i) => (
        <div
          key={i}
          className={`flex items-end gap-2 ${i % 2 === 0 ? "justify-start" : "justify-end"}`}
        >
          {i % 2 === 0 && <div className="skeleton w-8 h-8 rounded-full shrink-0" />}
          <div className="flex flex-col gap-1">
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-10 w-48 rounded-xl" />
          </div>
          {i % 2 !== 0 && <div className="skeleton w-8 h-8 rounded-full shrink-0" />}
        </div>
      ))}
    </div>
  );
};

export default MessageSkeleton;
