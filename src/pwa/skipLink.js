/** Hash router safety: focusing the main region must NOT replace #/tasks in URL. */
export function registerSkipLink() {
  document.querySelector('.ccfs-skip-link')?.addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('ccfs-main')?.focus();
  });
}
