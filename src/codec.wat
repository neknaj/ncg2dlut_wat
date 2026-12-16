(module
  ;; Size check for the draft 64-byte header. No multiplication overflow.
  (func (export "valid_size") (param $bytes i64) (param $w i64) (param $h i64) (result i32)
    (local $cells i64)
    (if (i64.lt_u (local.get $bytes) (i64.const 64)) (then (return (i32.const 0))))
    (if (i32.or (i64.eqz (local.get $w)) (i64.eqz (local.get $h))) (then (return (i32.const 0))))
    (if (i64.ne (i64.and (local.get $bytes) (i64.const 7)) (i64.const 0))
      (then (return (i32.const 0))))
    (local.set $cells (i64.sub (i64.shr_u (local.get $bytes) (i64.const 3)) (i64.const 8)))
    (i32.and (i64.eqz (i64.rem_u (local.get $cells) (local.get $w)))
             (i64.eq (i64.div_u (local.get $cells) (local.get $w)) (local.get $h)))))
