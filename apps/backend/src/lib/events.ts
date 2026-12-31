import { EventEmitter } from "node:events";

export interface HouseholdEvent {
  householdId: string;
  event: string;
  payload: unknown;
}

class HouseholdEventBus extends EventEmitter {
  emitHousehold(householdId: string, event: string, payload: unknown): void {
    this.emit(householdId, { householdId, event, payload } satisfies HouseholdEvent);
  }

  subscribeHousehold(householdId: string, listener: (msg: HouseholdEvent) => void): () => void {
    this.on(householdId, listener);
    return () => this.off(householdId, listener);
  }
}

export const householdEvents = new HouseholdEventBus();

