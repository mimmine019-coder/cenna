import { Crosshair, Menu, X } from 'lucide-react'
import { useState } from 'react'

export function Navbar() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <nav className="navbar" aria-label="Điều hướng chính">
      <a className="brand" href="#top" onClick={close} aria-label="ĐỎ NHẠY FF trang chủ">
        <span className="brand-mark"><Crosshair size={21} /></span>
        <span>ĐỎ NHẠY <b>FF</b></span>
      </a>
      <button className="nav-toggle" type="button" aria-expanded={open} aria-label="Mở menu" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      <div className={`nav-links ${open ? 'open' : ''}`}>
        <a href="#generator" onClick={close}>Tạo độ nhạy</a>
        <a href="#features" onClick={close}>Tính năng</a>
        <a href="#guide" onClick={close}>Hướng dẫn</a>
        <a href="#history" onClick={close}>Lịch sử</a>
      </div>
    </nav>
  )
}
