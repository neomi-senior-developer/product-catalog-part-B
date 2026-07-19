export interface ODataResponse<T> {
  value: T[];
  /**
   * Present when the service applies server-driven paging and more pages remain.
   * Northwind caps collection responses at 20 entities regardless of `$top`, so
   * this link must be followed to retrieve a complete collection.
   */
  '@odata.nextLink'?: string;
}
