/** The restaurant chosen for the worker pages, or null when an admin sees all restaurants ("Wszystkie") or none is stored. */
export function chosenRestaurantId(): string | null {
  const stored = localStorage.getItem('restaurantId');
  return stored === null || stored === '' || stored === 'null' ? null : stored;
}
