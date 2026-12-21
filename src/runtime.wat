(module
  (import "env" "memory" (memory 1))

  ;; Store one byte per LUT for the overview and return the nonempty count.
  (func (export "index_luts") (param $lut i32) (param $dest i32) (param $n i32) (result i32)
    (local $count i32) (local $used i32)
    (loop $scan
      (local.set $used (i64.ne (i64.load (local.get $lut)) (i64.const 0)))
      (i32.store8 (local.get $dest) (local.get $used))
      (local.set $count (i32.add (local.get $count) (local.get $used)))
      (local.set $lut (i32.add (local.get $lut) (i32.const 8)))
      (local.set $dest (i32.add (local.get $dest) (i32.const 1)))
      (br_if $scan (local.tee $n (i32.sub (local.get $n) (i32.const 1)))))
    (local.get $count))

  ;; Read the facing bit from a neighbor, then place it in the input nibble.
  (func $input (param $p i32) (param $stride i32) (result i64)
    (local $bits i32)
    (local.set $bits
      (i32.shr_u (i32.and (i32.load8_u (i32.sub (local.get $p) (local.get $stride)))
                          (i32.const 4)) (i32.const 2)))
    (local.set $bits (i32.or (local.get $bits)
      (i32.shr_u (i32.and (i32.load8_u offset=1 (local.get $p))
                          (i32.const 8)) (i32.const 2))))
    (local.set $bits (i32.or (local.get $bits)
      (i32.shl (i32.and (i32.load8_u (i32.add (local.get $p) (local.get $stride)))
                        (i32.const 1)) (i32.const 2))))
    (local.set $bits (i32.or (local.get $bits)
      (i32.shl (i32.and (i32.load8_u (i32.sub (local.get $p) (i32.const 1)))
                        (i32.const 2)) (i32.const 2))))
    (i64.extend_i32_u (local.get $bits)))

  ;; The host supplies positive dimensions and three disjoint buffers.
  (func (export "next") (export "step") (param $width i32) (param $height i32)
      (param $lut i32) (param $curr i32) (param $next i32)
    (local $stride i32) (local $index i32) (local $remaining i32)
    (local.set $stride (i32.add (local.get $width) (i32.const 2)))
    (local.set $index (i32.add (local.get $stride) (i32.const 1)))
    (loop $row
      (local.set $remaining (local.get $width))
      (loop $cell
        (i32.store8 (i32.add (local.get $next) (local.get $index))
          (i32.and (i32.const 15)
            (i32.wrap_i64 (i64.shr_u (i64.load (local.get $lut))
              (i64.shl (call $input (i32.add (local.get $curr) (local.get $index))
                                    (local.get $stride)) (i64.const 2))))))
        (local.set $lut (i32.add (local.get $lut) (i32.const 8)))
        (local.set $index (i32.add (local.get $index) (i32.const 1)))
        (br_if $cell (local.tee $remaining (i32.sub (local.get $remaining) (i32.const 1)))))
      (local.set $index (i32.add (local.get $index) (i32.const 2)))
      (br_if $row (local.tee $height (i32.sub (local.get $height) (i32.const 1)))))))
