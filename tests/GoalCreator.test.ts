import { describe, it, expect, beforeEach } from "vitest";
import { stringUtf8CV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_TARGET_AMOUNT = 101;
const ERR_INVALID_DEADLINE = 102;
const ERR_INVALID_PENALTY_RATE = 103;
const ERR_INVALID_GOAL_TYPE = 104;
const ERR_INVALID_INTEREST_RATE = 105;
const ERR_INVALID_GRACE_PERIOD = 106;
const ERR_INVALID_CURRENCY = 107;
const ERR_INVALID_MIN_DEPOSIT = 108;
const ERR_INVALID_MAX_WITHDRAW = 109;
const ERR_GOAL_ALREADY_EXISTS = 110;
const ERR_GOAL_NOT_FOUND = 111;
const ERR_INVALID_UPDATE_PARAM = 112;
const ERR_MAX_GOALS_EXCEEDED = 113;
const ERR_AUTHORITY_NOT_VERIFIED = 114;
const ERR_INVALID_LOCATION = 117;
const ERR_INVALID_VOTING_THRESHOLD = 118;
const ERR_INVALID_CONTRIB_AMOUNT = 119;
const ERR_INVALID_CYCLE_DUR = 120;

interface Goal {
  name: string;
  targetAmount: number;
  deadline: number;
  penaltyRate: number;
  goalType: string;
  interestRate: number;
  gracePeriod: number;
  currency: string;
  minDeposit: number;
  maxWithdraw: number;
  timestamp: number;
  creator: string;
  status: boolean;
  location: string;
  votingThreshold: number;
  contribAmount: number;
  cycleDuration: number;
}

interface GoalUpdate {
  updateName: string;
  updateTargetAmount: number;
  updateDeadline: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class GoalCreatorMock {
  state: {
    nextGoalId: number;
    maxGoals: number;
    creationFee: number;
    authorityContract: string | null;
    goals: Map<number, Goal>;
    goalUpdates: Map<number, GoalUpdate>;
    goalsByName: Map<string, number>;
  } = {
    nextGoalId: 0,
    maxGoals: 1000,
    creationFee: 1000,
    authorityContract: null,
    goals: new Map(),
    goalUpdates: new Map(),
    goalsByName: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  authorities: Set<string> = new Set(["ST1TEST"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextGoalId: 0,
      maxGoals: 1000,
      creationFee: 1000,
      authorityContract: null,
      goals: new Map(),
      goalUpdates: new Map(),
      goalsByName: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.authorities = new Set(["ST1TEST"]);
    this.stxTransfers = [];
  }

  isVerifiedAuthority(principal: string): Result<boolean> {
    return { ok: true, value: this.authorities.has(principal) };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setCreationFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.creationFee = newFee;
    return { ok: true, value: true };
  }

  createGoal(
    name: string,
    targetAmount: number,
    deadline: number,
    penaltyRate: number,
    goalType: string,
    interestRate: number,
    gracePeriod: number,
    currency: string,
    minDeposit: number,
    maxWithdraw: number,
    location: string,
    votingThreshold: number,
    contribAmount: number,
    cycleDuration: number
  ): Result<number> {
    if (this.state.nextGoalId >= this.state.maxGoals) return { ok: false, value: ERR_MAX_GOALS_EXCEEDED };
    if (!name || name.length > 100) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    if (targetAmount <= 0) return { ok: false, value: ERR_INVALID_TARGET_AMOUNT };
    if (deadline <= this.blockHeight) return { ok: false, value: ERR_INVALID_DEADLINE };
    if (penaltyRate > 100) return { ok: false, value: ERR_INVALID_PENALTY_RATE };
    if (!["short-term", "long-term", "emergency"].includes(goalType)) return { ok: false, value: ERR_INVALID_GOAL_TYPE };
    if (interestRate > 20) return { ok: false, value: ERR_INVALID_INTEREST_RATE };
    if (gracePeriod > 30) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (minDeposit <= 0) return { ok: false, value: ERR_INVALID_MIN_DEPOSIT };
    if (maxWithdraw <= 0) return { ok: false, value: ERR_INVALID_MAX_WITHDRAW };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (votingThreshold <= 0 || votingThreshold > 100) return { ok: false, value: ERR_INVALID_VOTING_THRESHOLD };
    if (contribAmount <= 0) return { ok: false, value: ERR_INVALID_CONTRIB_AMOUNT };
    if (cycleDuration <= 0) return { ok: false, value: ERR_INVALID_CYCLE_DUR };
    if (!this.isVerifiedAuthority(this.caller).value) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.goalsByName.has(name)) return { ok: false, value: ERR_GOAL_ALREADY_EXISTS };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.creationFee, from: this.caller, to: this.state.authorityContract });

    const id = this.state.nextGoalId;
    const goal: Goal = {
      name,
      targetAmount,
      deadline,
      penaltyRate,
      goalType,
      interestRate,
      gracePeriod,
      currency,
      minDeposit,
      maxWithdraw,
      timestamp: this.blockHeight,
      creator: this.caller,
      status: true,
      location,
      votingThreshold,
      contribAmount,
      cycleDuration,
    };
    this.state.goals.set(id, goal);
    this.state.goalsByName.set(name, id);
    this.state.nextGoalId++;
    return { ok: true, value: id };
  }

  getGoal(id: number): Goal | null {
    return this.state.goals.get(id) || null;
  }

  updateGoal(id: number, updateName: string, updateTargetAmount: number, updateDeadline: number): Result<boolean> {
    const goal = this.state.goals.get(id);
    if (!goal) return { ok: false, value: false };
    if (goal.creator !== this.caller) return { ok: false, value: false };
    if (!updateName || updateName.length > 100) return { ok: false, value: false };
    if (updateTargetAmount <= 0) return { ok: false, value: false };
    if (updateDeadline <= this.blockHeight) return { ok: false, value: false };
    if (this.state.goalsByName.has(updateName) && this.state.goalsByName.get(updateName) !== id) {
      return { ok: false, value: false };
    }

    const updated: Goal = {
      ...goal,
      name: updateName,
      targetAmount: updateTargetAmount,
      deadline: updateDeadline,
      timestamp: this.blockHeight,
    };
    this.state.goals.set(id, updated);
    this.state.goalsByName.delete(goal.name);
    this.state.goalsByName.set(updateName, id);
    this.state.goalUpdates.set(id, {
      updateName,
      updateTargetAmount,
      updateDeadline,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getGoalCount(): Result<number> {
    return { ok: true, value: this.state.nextGoalId };
  }

  checkGoalExistence(name: string): Result<boolean> {
    return { ok: true, value: this.state.goalsByName.has(name) };
  }
}

describe("GoalCreator", () => {
  let contract: GoalCreatorMock;

  beforeEach(() => {
    contract = new GoalCreatorMock();
    contract.reset();
  });

  it("creates a goal successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createGoal(
      "SaveHouse",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const goal = contract.getGoal(0);
    expect(goal?.name).toBe("SaveHouse");
    expect(goal?.targetAmount).toBe(100000);
    expect(goal?.deadline).toBe(1000);
    expect(goal?.penaltyRate).toBe(5);
    expect(goal?.goalType).toBe("long-term");
    expect(goal?.interestRate).toBe(3);
    expect(goal?.gracePeriod).toBe(10);
    expect(goal?.currency).toBe("STX");
    expect(goal?.minDeposit).toBe(100);
    expect(goal?.maxWithdraw).toBe(50000);
    expect(goal?.location).toBe("CityA");
    expect(goal?.votingThreshold).toBe(70);
    expect(goal?.contribAmount).toBe(500);
    expect(goal?.cycleDuration).toBe(365);
    expect(contract.stxTransfers).toEqual([{ amount: 1000, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects duplicate goal names", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createGoal(
      "SaveHouse",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    const result = contract.createGoal(
      "SaveHouse",
      200000,
      2000,
      10,
      "short-term",
      5,
      15,
      "USD",
      200,
      100000,
      "CityB",
      80,
      1000,
      730
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_GOAL_ALREADY_EXISTS);
  });

  it("rejects non-authorized caller", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.caller = "ST2FAKE";
    contract.authorities = new Set();
    const result = contract.createGoal(
      "SaveCar",
      50000,
      500,
      3,
      "short-term",
      2,
      5,
      "BTC",
      50,
      25000,
      "TownC",
      60,
      250,
      180
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects goal creation without authority contract", () => {
    const result = contract.createGoal(
      "NoAuth",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid target amount", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createGoal(
      "InvalidTarget",
      0,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_TARGET_AMOUNT);
  });

  it("rejects invalid deadline", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.blockHeight = 1001;
    const result = contract.createGoal(
      "InvalidDeadline",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DEADLINE);
  });

  it("rejects invalid goal type", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createGoal(
      "InvalidType",
      100000,
      1000,
      5,
      "invalid",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_GOAL_TYPE);
  });

  it("updates a goal successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createGoal(
      "OldGoal",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    const result = contract.updateGoal(0, "NewGoal", 150000, 1500);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const goal = contract.getGoal(0);
    expect(goal?.name).toBe("NewGoal");
    expect(goal?.targetAmount).toBe(150000);
    expect(goal?.deadline).toBe(1500);
    const update = contract.state.goalUpdates.get(0);
    expect(update?.updateName).toBe("NewGoal");
    expect(update?.updateTargetAmount).toBe(150000);
    expect(update?.updateDeadline).toBe(1500);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent goal", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.updateGoal(99, "NewGoal", 150000, 1500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-creator", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createGoal(
      "TestGoal",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateGoal(0, "NewGoal", 150000, 1500);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets creation fee successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setCreationFee(2000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.creationFee).toBe(2000);
    contract.createGoal(
      "TestGoal",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(contract.stxTransfers).toEqual([{ amount: 2000, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects creation fee change without authority contract", () => {
    const result = contract.setCreationFee(2000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct goal count", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createGoal(
      "Goal1",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    contract.createGoal(
      "Goal2",
      200000,
      2000,
      10,
      "short-term",
      5,
      15,
      "USD",
      200,
      100000,
      "CityB",
      80,
      1000,
      730
    );
    const result = contract.getGoalCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks goal existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createGoal(
      "TestGoal",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    const result = contract.checkGoalExistence("TestGoal");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.checkGoalExistence("NonExistent");
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("parses goal parameters with Clarity types", () => {
    const name = stringUtf8CV("TestGoal");
    const targetAmount = uintCV(100000);
    const deadline = uintCV(1000);
    expect(name.value).toBe("TestGoal");
    expect(targetAmount.value).toEqual(BigInt(100000));
    expect(deadline.value).toEqual(BigInt(1000));
  });

  it("rejects goal creation with empty name", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createGoal(
      "",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_UPDATE_PARAM);
  });

  it("rejects goal creation with max goals exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.state.maxGoals = 1;
    contract.createGoal(
      "Goal1",
      100000,
      1000,
      5,
      "long-term",
      3,
      10,
      "STX",
      100,
      50000,
      "CityA",
      70,
      500,
      365
    );
    const result = contract.createGoal(
      "Goal2",
      200000,
      2000,
      10,
      "short-term",
      5,
      15,
      "USD",
      200,
      100000,
      "CityB",
      80,
      1000,
      730
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_GOALS_EXCEEDED);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});