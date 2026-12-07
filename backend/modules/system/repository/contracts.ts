export interface ReadinessRepository {
  ready(): Promise<boolean>;
}
