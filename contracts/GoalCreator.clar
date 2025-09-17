(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-TARGET-AMOUNT u101)
(define-constant ERR-INVALID-DEADLINE u102)
(define-constant ERR-INVALID-PENALTY-RATE u103)
(define-constant ERR-INVALID-GOAL-TYPE u104)
(define-constant ERR-INVALID-INTEREST-RATE u105)
(define-constant ERR-INVALID-GRACE-PERIOD u106)
(define-constant ERR-INVALID-CURRENCY u107)
(define-constant ERR-INVALID-MIN-DEPOSIT u108)
(define-constant ERR-INVALID-MAX-WITHDRAW u109)
(define-constant ERR-GOAL-ALREADY-EXISTS u110)
(define-constant ERR-GOAL-NOT-FOUND u111)
(define-constant ERR-INVALID-UPDATE-PARAM u112)
(define-constant ERR-MAX-GOALS-EXCEEDED u113)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u114)
(define-constant ERR-INVALID-STATUS u115)
(define-constant ERR-INVALID-TIMESTAMP u116)
(define-constant ERR-INVALID-LOCATION u117)
(define-constant ERR-INVALID-VOTING-THRESHOLD u118)
(define-constant ERR-INVALID-CONTRIB-AMOUNT u119)
(define-constant ERR-INVALID-CYCLE-DUR u120)

(define-data-var next-goal-id uint u0)
(define-data-var max-goals uint u1000)
(define-data-var creation-fee uint u1000)
(define-data-var authority-contract (optional principal) none)

(define-map goals
  uint
  {
    name: (string-utf8 100),
    target-amount: uint,
    deadline: uint,
    penalty-rate: uint,
    goal-type: (string-utf8 50),
    interest-rate: uint,
    grace-period: uint,
    currency: (string-utf8 20),
    min-deposit: uint,
    max-withdraw: uint,
    timestamp: uint,
    creator: principal,
    status: bool,
    location: (string-utf8 100),
    voting-threshold: uint,
    contrib-amount: uint,
    cycle-duration: uint
  }
)

(define-map goals-by-name
  (string-utf8 100)
  uint)

(define-map goal-updates
  uint
  {
    update-name: (string-utf8 100),
    update-target-amount: uint,
    update-deadline: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-goal (id uint))
  (map-get? goals id)
)

(define-read-only (get-goal-updates (id uint))
  (map-get? goal-updates id)
)

(define-read-only (is-goal-registered (name (string-utf8 100)))
  (is-some (map-get? goals-by-name name))
)

(define-private (validate-name (name (string-utf8 100)))
  (if (and (> (len name) u0) (<= (len name) u100))
      (ok true)
      (err ERR-INVALID-UPDATE-PARAM))
)

(define-private (validate-target-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-TARGET-AMOUNT))
)

(define-private (validate-deadline (dl uint))
  (if (> dl block-height)
      (ok true)
      (err ERR-INVALID-DEADLINE))
)

(define-private (validate-penalty-rate (rate uint))
  (if (<= rate u100)
      (ok true)
      (err ERR-INVALID-PENALTY-RATE))
)

(define-private (validate-goal-type (type (string-utf8 50)))
  (if (or (is-eq type "short-term") (is-eq type "long-term") (is-eq type "emergency"))
      (ok true)
      (err ERR-INVALID-GOAL-TYPE))
)

(define-private (validate-interest-rate (rate uint))
  (if (<= rate u20)
      (ok true)
      (err ERR-INVALID-INTEREST-RATE))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u30)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-currency (cur (string-utf8 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-min-deposit (min uint))
  (if (> min u0)
      (ok true)
      (err ERR-INVALID-MIN-DEPOSIT))
)

(define-private (validate-max-withdraw (max uint))
  (if (> max u0)
      (ok true)
      (err ERR-INVALID-MAX-WITHDRAW))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-voting-threshold (threshold uint))
  (if (and (> threshold u0) (<= threshold u100))
      (ok true)
      (err ERR-INVALID-VOTING-THRESHOLD))
)

(define-private (validate-contrib-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-CONTRIB-AMOUNT))
)

(define-private (validate-cycle-duration (duration uint))
  (if (> duration u0)
      (ok true)
      (err ERR-INVALID-CYCLE-DUR))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-goals (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-MAX-GOALS-EXCEEDED))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set max-goals new-max)
    (ok true)
  )
)

(define-public (set-creation-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set creation-fee new-fee)
    (ok true)
  )
)

(define-public (create-goal
  (goal-name (string-utf8 100))
  (target-amount uint)
  (deadline uint)
  (penalty-rate uint)
  (goal-type (string-utf8 50))
  (interest-rate uint)
  (grace-period uint)
  (currency (string-utf8 20))
  (min-deposit uint)
  (max-withdraw uint)
  (location (string-utf8 100))
  (voting-threshold uint)
  (contrib-amount uint)
  (cycle-duration uint)
)
  (let (
        (next-id (var-get next-goal-id))
        (current-max (var-get max-goals))
        (authority (var-get authority-contract))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-GOALS-EXCEEDED))
    (try! (validate-name goal-name))
    (try! (validate-target-amount target-amount))
    (try! (validate-deadline deadline))
    (try! (validate-penalty-rate penalty-rate))
    (try! (validate-goal-type goal-type))
    (try! (validate-interest-rate interest-rate))
    (try! (validate-grace-period grace-period))
    (try! (validate-currency currency))
    (try! (validate-min-deposit min-deposit))
    (try! (validate-max-withdraw max-withdraw))
    (try! (validate-location location))
    (try! (validate-voting-threshold voting-threshold))
    (try! (validate-contrib-amount contrib-amount))
    (try! (validate-cycle-duration cycle-duration))
    (asserts! (is-none (map-get? goals-by-name goal-name)) (err ERR-GOAL-ALREADY-EXISTS))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get creation-fee) tx-sender authority-recipient))
    )
    (map-set goals next-id
      {
        name: goal-name,
        target-amount: target-amount,
        deadline: deadline,
        penalty-rate: penalty-rate,
        goal-type: goal-type,
        interest-rate: interest-rate,
        grace-period: grace-period,
        currency: currency,
        min-deposit: min-deposit,
        max-withdraw: max-withdraw,
        timestamp: block-height,
        creator: tx-sender,
        status: true,
        location: location,
        voting-threshold: voting-threshold,
        contrib-amount: contrib-amount,
        cycle-duration: cycle-duration
      }
    )
    (map-set goals-by-name goal-name next-id)
    (var-set next-goal-id (+ next-id u1))
    (print { event: "goal-created", id: next-id })
    (ok next-id)
  )
)

(define-public (update-goal
  (goal-id uint)
  (update-name (string-utf8 100))
  (update-target-amount uint)
  (update-deadline uint)
)
  (let ((goal (map-get? goals goal-id)))
    (match goal
      g
        (begin
          (asserts! (is-eq (get creator g) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-name update-name))
          (try! (validate-target-amount update-target-amount))
          (try! (validate-deadline update-deadline))
          (let ((existing (map-get? goals-by-name update-name)))
            (match existing
              existing-id
                (asserts! (is-eq existing-id goal-id) (err ERR-GOAL-ALREADY-EXISTS))
              (begin true)
            )
          )
          (let ((old-name (get name g)))
            (if (is-eq old-name update-name)
                (ok true)
                (begin
                  (map-delete goals-by-name old-name)
                  (map-set goals-by-name update-name goal-id)
                  (ok true)
                )
            )
          )
          (map-set goals goal-id
            {
              name: update-name,
              target-amount: update-target-amount,
              deadline: update-deadline,
              penalty-rate: (get penalty-rate g),
              goal-type: (get goal-type g),
              interest-rate: (get interest-rate g),
              grace-period: (get grace-period g),
              currency: (get currency g),
              min-deposit: (get min-deposit g),
              max-withdraw: (get max-withdraw g),
              timestamp: block-height,
              creator: (get creator g),
              status: (get status g),
              location: (get location g),
              voting-threshold: (get voting-threshold g),
              contrib-amount: (get contrib-amount g),
              cycle-duration: (get cycle-duration g)
            }
          )
          (map-set goal-updates goal-id
            {
              update-name: update-name,
              update-target-amount: update-target-amount,
              update-deadline: update-deadline,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "goal-updated", id: goal-id })
          (ok true)
        )
      (err ERR-GOAL-NOT-FOUND)
    )
  )
)

(define-public (get-goal-count)
  (ok (var-get next-goal-id))
)

(define-public (check-goal-existence (name (string-utf8 100)))
  (ok (is-goal-registered name))
)