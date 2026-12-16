(module
  (import "env" "memory" (memory 1))
  (import "transform" "transform_lut" (func $transform (param i64 i32) (result i64)))

  (func $address (param $base i32) (param $stride i32) (param $x i32) (param $y i32) (result i32)
    (i32.add (local.get $base)
      (i32.mul (i32.const 8) (i32.add (local.get $x) (i32.mul (local.get $y) (local.get $stride))))))

  (func (export "copy_rect") (param $src i32) (param $ss i32) (param $dst i32) (param $ds i32)
      (param $w i32) (param $h i32)
    (local $y i32)
    (block $done (loop $rows
      (br_if $done (i32.ge_u (local.get $y) (local.get $h)))
      (memory.copy (call $address (local.get $dst) (local.get $ds) (i32.const 0) (local.get $y))
                   (call $address (local.get $src) (local.get $ss) (i32.const 0) (local.get $y))
                   (i32.mul (local.get $w) (i32.const 8)))
      (local.set $y (i32.add (local.get $y) (i32.const 1)))
      (br $rows))))

  (func (export "fill_rect") (param $dst i32) (param $stride i32)
      (param $w i32) (param $h i32) (param $value i64)
    (local $x i32) (local $y i32)
    (block $done (loop $rows
      (br_if $done (i32.ge_u (local.get $y) (local.get $h)))
      (local.set $x (i32.const 0))
      (block $endRow (loop $cells
        (br_if $endRow (i32.ge_u (local.get $x) (local.get $w)))
        (i64.store (call $address (local.get $dst) (local.get $stride) (local.get $x) (local.get $y))
                   (local.get $value))
        (local.set $x (i32.add (local.get $x) (i32.const 1)))
        (br $cells)))
      (local.set $y (i32.add (local.get $y) (i32.const 1)))
      (br $rows))))

  (func $reverse (param $size i32) (param $i i32) (result i32)
    (i32.sub (i32.sub (local.get $size) (i32.const 1)) (local.get $i)))

  (func (export "transform_rect") (param $src i32) (param $ss i32) (param $dst i32) (param $ds i32)
      (param $w i32) (param $h i32) (param $t i32)
    (local $x i32) (local $y i32) (local $u i32) (local $v i32)
    (local $swap i32) (local $flipX i32) (local $flipY i32) (local $mask i32)
    ;; Reverse source axes before transposition. Each bit selects one transform ID.
    (local.set $mask (i32.shl (i32.const 1) (local.get $t)))
    (local.set $swap (i32.and (local.get $mask) (i32.const 0xca)))  ;; 1,3,6,7
    (local.set $flipX (i32.and (local.get $mask) (i32.const 0x9c))) ;; 2,3,4,7
    (local.set $flipY (i32.and (local.get $mask) (i32.const 0xa6))) ;; 1,2,5,7
    (block $done (loop $rows
      (br_if $done (i32.ge_u (local.get $y) (local.get $h)))
      (local.set $v (select (call $reverse (local.get $h) (local.get $y)) (local.get $y) (local.get $flipY)))
      (local.set $x (i32.const 0))
      (block $endRow (loop $cells
        (br_if $endRow (i32.ge_u (local.get $x) (local.get $w)))
        (local.set $u (select (call $reverse (local.get $w) (local.get $x)) (local.get $x) (local.get $flipX)))
        (i64.store
          (call $address (local.get $dst) (local.get $ds)
            (select (local.get $v) (local.get $u) (local.get $swap))
            (select (local.get $u) (local.get $v) (local.get $swap)))
          (call $transform
            (i64.load (call $address (local.get $src) (local.get $ss) (local.get $x) (local.get $y)))
            (local.get $t)))
        (local.set $x (i32.add (local.get $x) (i32.const 1)))
        (br $cells)))
      (local.set $y (i32.add (local.get $y) (i32.const 1)))
      (br $rows)))))
