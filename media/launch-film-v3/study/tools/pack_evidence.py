import shutil, os
from PIL import Image
S='/tmp/claude-0/media/v3/study/strips/'
D='/home/user/HR-Payroll/.claude/worktrees/agent-a2212649e7a6c64bd/media/launch-film-v3/study/evidence/'
m={
 'oracle_occluder_wipe_4.5s.jpg':'oracle_01.jpg',
 'oracle_curved_wipe_13.3s.jpg':'oracle_03.jpg',
 'oracle_lens_scale_through_29.4s.jpg':'oracle_06.jpg',
 'oracle_dip_end_card_50.2s.jpg':'oracle_12.jpg',
 'oracle_crop_underline.jpg':'crop_underline.jpg',
 'oracle_crop_word_append.jpg':'crop_with_oracle.jpg',
 'oracle_text_cards_a.jpg':'oracle_text_a.jpg',
 'oracle_text_cards_b.jpg':'oracle_text_b.jpg',
 'sap_shape_wipe_and_flash_f40-111.jpg':'sap_native_a.jpg',
 'sap_flash_and_lower_third_f160-240.jpg':'sap_native_b.jpg',
 'sap_flashes_f660_f934_f1494.jpg':'sap_flashes.jpg',
 'sap_logo_reveal_and_slice_B54-56.jpg':'sap_18.jpg',
 'odoo_logo_morph_and_zoom_B00-02.jpg':'odoo_00.jpg',
 'odoo_whip_B06-08.jpg':'odoo_02.jpg',
 'odoo_doc_slide_B09-11.jpg':'odoo_03.jpg',
 'odoo_whip_and_dim_B39-41.jpg':'odoo_13.jpg',
 'odoo_palette_and_dashboards_B42-44.jpg':'odoo_14.jpg',
 'odoo_chart_zoom_B45-47.jpg':'odoo_15.jpg',
 'odoo_slide_in_B51-53.jpg':'odoo_17.jpg',
 'odoo_ring_contract_and_logo_B54-56.jpg':'odoo_18.jpg',
 'oracle_shot_check.jpg':'shotcheck_oracle_0.jpg',
 'sap_shot_check_a.jpg':'shotcheck_sap_0.jpg',
 'sap_shot_check_b.jpg':'shotcheck_sap_1.jpg',
 'odoo_shot_check_a.jpg':'shotcheck_odoo_0.jpg',
 'odoo_shot_check_b.jpg':'shotcheck_odoo_1.jpg',
 'kit_reel_whip_after_fix.jpg':'reel_whip2.jpg',
 'kit_reel_shape_wipe_after_fix.jpg':'reel_shape2.jpg',
 'kit_reel_stills.jpg':'kit_stills.jpg',
}
tot=0
for dst,src in m.items():
    if not os.path.exists(S+src): print('missing',src); continue
    im=Image.open(S+src).convert('RGB')
    if im.width>1600: im=im.resize((1600,int(im.height*1600/im.width)))
    im.save(D+dst,quality=70,optimize=True)
    tot+=os.path.getsize(D+dst)
print(len(m),'files',round(tot/1e6,2),'MB')
