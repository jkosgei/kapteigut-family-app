-- Starting tree: Generations 0 to 2 from the family lineage chart
-- ("Our Family Lineage", Kaprop Family Retreat, 26-27 November 2026).
-- Children of Kipsang are linked to him only, because the chart does not say
-- which wife each child is from. Kipkirei's parents are unknown, so his
-- siblings are linked through one unnamed placeholder parent.

do $$
declare
  unknown_parent uuid;
  kipkirei uuid;
  tabutmoi uuid;
  kipsang uuid;
  tebesi uuid;
  monica uuid;
  p uuid;
  h uuid;
  rec record;
begin
  insert into people (first_name, is_placeholder, is_living, generation, notes)
    values ('Unknown parent of Kipkirei', true, false, -1, 'Placeholder: names not known')
    returning id into unknown_parent;

  insert into people (first_name, second_name, gender, is_living, generation)
    values ('Kipkirei', 'Arap Teigut', 'male', false, 0) returning id into kipkirei;
  insert into people (first_name, gender, is_living, generation)
    values ('Tabutmoi', 'female', false, 0) returning id into tabutmoi;
  insert into relationships (person_a, person_b, kind, spouse_order) values (kipkirei, tabutmoi, 'spouse_of', 1);
  insert into relationships (person_a, person_b, kind) values (unknown_parent, kipkirei, 'parent_of');

  -- Kipkirei's siblings (the "wider family" on the chart).
  for rec in select * from (values
    ('Chesungul', null::text, 'Arwos'),
    ('Kiptagum', null, 'Arwos. Married to Bot Chererwei; children Chererwei, David Arap Letting, Kipkemboi Joas Arap Letting, Chelimo Nelly'),
    ('Kimutwol', 'Arap Teigut', 'Chepngarngaret. Married to Tabaes and a second wife; children Kipnyei Arab Busienei, Kimanai Arap Murrey, Chelulei Kaptingei and a daughter'),
    ('Kipterer', 'Arap Teigut', 'Kipsigis, Sosiot - Chemamul. Two wives, several children'),
    ('Chemulwo', null, 'Disappeared with longet and kwanget, never to be seen again')
  ) as s(first_name, second_name, notes)
  loop
    insert into people (first_name, second_name, is_living, generation, notes)
      values (rec.first_name, rec.second_name, false, 0, rec.notes) returning id into p;
    insert into relationships (person_a, person_b, kind) values (unknown_parent, p, 'parent_of');
  end loop;

  -- Generation 1.
  insert into people (first_name, second_name, known_as, gender, is_living, generation)
    values ('Kipsang', 'Arap Teigut', 'Arap Rop', 'male', false, 1) returning id into kipsang;
  insert into relationships (person_a, person_b, kind) values (kipkirei, kipsang, 'parent_of'), (tabutmoi, kipsang, 'parent_of');

  insert into people (first_name, gender, married_in_from, generation)
    values ('Tebesi', 'female', 'Kaplangu family, Kapsirichoi', 1) returning id into tebesi;
  insert into people (first_name, second_name, other_names, gender, married_in_from, generation)
    values ('Monica', 'Chelel', 'Tabkili', 'female', 'Kapngey, Aldai', 1) returning id into monica;
  insert into relationships (person_a, person_b, kind, spouse_order)
    values (kipsang, tebesi, 'spouse_of', 1), (kipsang, monica, 'spouse_of', 2);

  for rec in select * from (values
    ('Andony', 'Arap Birgen', 'male', 'Kaptait'),
    ('Veronica', 'Chepkosgei', 'female', 'Married to Cheminon'),
    ('Kipsugut', 'Gabriel Arap Rono', 'male', 'Soiyet - Keteng')
  ) as s(first_name, second_name, gender, notes)
  loop
    insert into people (first_name, second_name, gender, generation, notes)
      values (rec.first_name, rec.second_name, rec.gender, 1, rec.notes) returning id into p;
    insert into relationships (person_a, person_b, kind) values (kipkirei, p, 'parent_of'), (tabutmoi, p, 'parent_of');
  end loop;

  -- Generation 2: Kipsang's twelve children, in the chart's order. The four sons
  -- named at the retreat and each daughter head a house.
  for rec in select * from (values
    (1, 'Esther', 'Chemeli', 'Bot Kirwa', 'female', 'Kap Esther', 'daughter', null::text),
    (2, 'Cheptoo', null, 'Bot Sitienei', 'female', 'Kap Cheptoo', 'daughter', null),
    (3, 'Kimaiyo', 'Kipsang Arap Rop', 'Jackson; Arap Sang', 'male', 'Kap-Arap Rop', 'son', null),
    (4, 'Cheboo', 'Margeret', null, 'female', 'Kap Margeret', 'daughter', null),
    (5, 'Kipkoech', 'David Arap Sang', null, 'male', 'Kap-Malakwen', 'son', null),
    (6, 'Cherotich', 'Patropah', null, 'female', 'Kap Patropah', 'daughter', null),
    (7, 'Kimeli', 'Ezekiel Arap Ngetich', 'Jacklie', 'male', 'Kap-Ngetich', 'son', null),
    (8, 'Kipchumba', null, 'Chesungul', 'male', null, null, 'Passed without marriage'),
    (9, 'Kipkosgei', 'Arap Lelmengit Thomas Sang', null, 'male', 'Kap-Lelmengit', 'son', null),
    (10, 'Chepketer', 'Christina', null, 'female', 'Kap Christina', 'daughter', null),
    (11, 'Chebitok', 'Elizabeth', null, 'female', 'Kap Elizabeth', 'daughter', null),
    (12, 'Chepkogei', 'Elizeba', null, 'female', 'Kap Elizeba', 'daughter', null)
  ) as s(n, first_name, second_name, other_names, gender, house_name, house_kind_text, notes)
  order by n
  loop
    insert into people (first_name, second_name, other_names, gender, generation, notes, is_living)
      values (rec.first_name, rec.second_name, rec.other_names, rec.gender, 2, rec.notes, rec.notes is null) returning id into p;
    insert into relationships (person_a, person_b, kind) values (kipsang, p, 'parent_of');
    if rec.house_name is not null then
      insert into houses (name, kind, head_person_id)
        values (rec.house_name, rec.house_kind_text::house_kind, p) returning id into h;
      update people set house_id = h where id = p;
    end if;
  end loop;
end;
$$;
