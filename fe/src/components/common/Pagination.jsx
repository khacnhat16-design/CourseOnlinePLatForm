export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
  itemName = 'bản ghi',
}) {
  if (totalPages <= 1) return null;

  const startIdx = (currentPage - 1) * itemsPerPage + 1;
  const endIdx = Math.min(currentPage * itemsPerPage, totalItems);

  // Tính toán danh sách số trang hiển thị gọn gàng (hỗ trợ ellipsis nếu nhiều trang)
  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [];
    if (currentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, '...', totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
    }
    return pages;
  };

  return (
    <div className="px-5 py-4 bg-surface border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-body-sm text-secondary-text">
        Hiển thị <span className="font-semibold text-navy">{startIdx}</span> -{' '}
        <span className="font-semibold text-navy">{endIdx}</span> trên tổng số{' '}
        <span className="font-semibold text-navy">{totalItems}</span> {itemName}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="px-3 py-1.5 rounded-md border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-label text-label-md flex items-center gap-1 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
          <span className="hidden sm:inline">Trang trước</span>
        </button>

        {getPageNumbers().map((page, idx) => {
          if (page === '...') {
            return (
              <span key={`dots-${idx}`} className="w-8 h-8 flex items-center justify-center text-secondary-text text-sm select-none">
                ...
              </span>
            );
          }
          const isCurrent = currentPage === page;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              className={`w-8 h-8 rounded-md font-label text-label-md font-semibold transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle'
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="px-3 py-1.5 rounded-md border border-border bg-surface text-secondary-text hover:text-navy hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-label text-label-md flex items-center gap-1 cursor-pointer"
        >
          <span className="hidden sm:inline">Trang sau</span>
          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
        </button>
      </div>
    </div>
  );
}
