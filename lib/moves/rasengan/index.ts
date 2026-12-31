import { createChargeMove } from "../shared/charge";
import { createEffect } from "./effect";
import { createGesture } from "./gesture";

export const createRasengan = () => createChargeMove(createGesture(), createEffect());
