import React from 'react';
import { X } from 'lucide-react';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#FAF8F2] sketch-box rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-zinc-900">操作说明与脑洞指南</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-8 h-8 rounded border border-zinc-900 bg-white flex items-center justify-center hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-zinc-800 max-h-[75dvh] overflow-y-auto">
          <section className="space-y-1.5">
            <h3 className="font-extrabold text-zinc-900">电脑端操作</h3>
            <ul className="space-y-1 text-xs text-zinc-700 leading-relaxed">
              <li>移动：A / D 或 ← / →</li>
              <li>跳跃 / 二段跳：空格 / W / ↑（解锁三段跳能力后可在空中再跳一次）</li>
              <li>粉笔冲刺：Shift 或 K 键，快速闪避尖刺与飞跃长沟壑</li>
              <li>场景交互：靠近文字牌或切换按钮按 E，或直接鼠标点击文字与拖拽道具</li>
              <li>快捷操作：P / Esc 暂停，R 键瞬间重开本关</li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-extrabold text-zinc-900">手机触屏操作</h3>
            <ul className="space-y-1 text-xs text-zinc-700 leading-relaxed">
              <li>左下角虚拟摇杆控制左右移动，右下角按钮控制二段跳、冲刺与交互</li>
              <li>文字机关、切换按钮、橡皮擦、木桥、气球与可拖弹簧垫均支持直接点击或拖动</li>
            </ul>
          </section>

          <section className="space-y-1.5 bg-amber-50 border border-amber-300 rounded-lg p-3.5">
            <h3 className="font-extrabold text-amber-900">茶叶蛋式脑洞与新道具法则</h3>
            <p className="text-xs text-zinc-700 leading-relaxed">
              试着点改文字牌改写风向与规则、踩下或点击圆形切换按钮、借鼓风机风道升空、抓着漂浮气球滑翔、把可拖弹簧垫搬到深坑前，并在长关卡中点亮蓝色存档小旗。隐藏入口靠近时才会微微发光！
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
