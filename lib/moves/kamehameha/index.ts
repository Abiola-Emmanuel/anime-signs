import { createChargeMove } from "../shared/charge";
import { createEffect } from "./effect";
import { createGesture } from "./gesture";

export const createKamehameha = () => createChargeMove(createGesture(), createEffect());
